// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";

const BOARD = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";
const CARD = "22222222-8c1a-4e7b-9a43-2f0d6c1e9b10";
const LIST = "33333333-8c1a-4e7b-9a43-2f0d6c1e9b10";
const ITEM = "44444444-8c1a-4e7b-9a43-2f0d6c1e9b10";
const OTHER = "55555555-8c1a-4e7b-9a43-2f0d6c1e9b10";
const PATH = `/quadros/${BOARD}`;
const NOW = "2026-12-22T15:30:00.000Z";
const GENERIC = "Não foi possível salvar agora. Tente de novo.";
const CARD_NOT_FOUND = "Card não encontrado. Ele pode ter sido arquivado ou apagado.";
const LIST_NOT_FOUND = "Checklist não encontrado. Ele pode ter sido excluído.";
const ITEM_NOT_FOUND = "Item não encontrado. Ele pode ter sido excluído.";

const supabase = { from: vi.fn() };
const requireUser = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { revalidatePath } = await import("next/cache");
const actions = await import("./checklists");

const list = { boardId: BOARD, checklistId: LIST };
const item = { ...list, itemId: ITEM };
const INPUTS = {
  createChecklist: { boardId: BOARD, cardId: CARD, checklistId: LIST, title: "Publicar" },
  renameChecklist: { ...list, title: "Publicar" },
  deleteChecklist: list,
  createItem: { ...item, content: "Testar" },
  createItems: { ...list, items: [{ itemId: ITEM, content: "Testar", done: false }] },
  restoreItem: { ...item, content: "Testar", position: 2, done: true },
  updateItem: { ...item, content: "Testar" },
  setItemDone: { ...item, done: true },
  deleteItem: item,
};
const names = Object.keys(INPUTS);
const run = (name, fields) => actions[name]({ ...INPUTS[name], ...fields });

let query;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireUser.mockResolvedValue({ supabase, userId: "user-1" });
  query = fakeQuery({ data: [{ id: ITEM }], error: null });
  supabase.from.mockReturnValue(query);
});

// Criar faz duas consultas: lê o pai (com os irmãos) e grava.
function mockCreate(parent, insertResult = { data: null, error: null }) {
  const read = fakeQuery({ data: parent, error: null });
  const insert = fakeQuery(insertResult);
  supabase.from.mockReturnValueOnce(read).mockReturnValueOnce(insert);
  return { read, insert };
}

describe("todas as actions", () => {
  it.each(names)("%s leva ao login, sem tocar no banco, quando não há sessão", async (name) => {
    requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

    await expect(run(name)).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it.each(names)("%s recusa id inválido e campo a mais sem chamar o banco", async (name) => {
    expect(await run(name, { checklistId: "x" })).toEqual({ error: LIST_NOT_FOUND });
    expect(await run(name, { user_id: OTHER })).toEqual({ error: GENERIC });
    expect(await actions[name](undefined)).toHaveProperty("error");
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it.each(names)("%s oferece nova tentativa e registra só o código na falha", async (name) => {
    query.result = { data: null, error: { code: "PGRST000", message: "detalhe" } };
    expect(await run(name)).toEqual({ error: GENERIC, canRetry: true });
    expect(console.error).toHaveBeenCalledWith(expect.any(String), { code: "PGRST000" });

    supabase.from.mockImplementation(() => {
      throw new TypeError("fetch failed");
    });
    expect(await run(name)).toEqual({ error: GENERIC, canRetry: true });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("textos", () => {
  it.each([
    ["createChecklist", { title: "  " }, "Digite o título do checklist"],
    ["renameChecklist", { title: "a".repeat(121) }, "Use até 120 caracteres no título"],
    ["createItem", { content: " \n " }, "Digite o texto do item"],
    ["updateItem", { content: "a".repeat(301) }, "Use até 300 caracteres no item"],
  ])("%s explica o texto inválido", async (name, fields, error) => {
    expect(await run(name, fields)).toEqual({ error });
    expect(supabase.from).not.toHaveBeenCalled();
  });
});

describe("createChecklist", () => {
  it("cria no fim do card ativo deste quadro, com o id que veio da tela", async () => {
    const { read, insert } = mockCreate({
      id: CARD,
      checklists: [{ id: OTHER, position: 4 }, { id: ITEM, position: 1 }],
    });

    expect(await run("createChecklist", { title: " Publicar " })).toEqual({ ok: true, position: 5 });
    expect(read.eq).toHaveBeenCalledWith("id", CARD);
    expect(read.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(read.is).toHaveBeenCalledWith("archived_at", null);
    expect(insert.insert).toHaveBeenCalledWith({
      id: LIST,
      card_id: CARD,
      title: "Publicar",
      position: 5,
    });
  });

  it("não cria em card arquivado, apagado ou de outra pessoa", async () => {
    mockCreate(null);

    expect(await run("createChecklist")).toEqual({ error: CARD_NOT_FOUND });
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("repetir depois de perder a resposta não duplica", async () => {
    mockCreate({ id: CARD, checklists: [{ id: LIST, position: 3 }] });

    expect(await run("createChecklist")).toEqual({ ok: true, position: 3 });
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });
});

describe("createItem", () => {
  it("cria no fim e atualiza o progresso do quadro", async () => {
    const { read, insert } = mockCreate({ id: LIST, checklist_items: [] });

    expect(await run("createItem")).toEqual({ ok: true, position: 0 });
    expect(read.eq).toHaveBeenCalledWith("cards.board_id", BOARD);
    expect(read.is).toHaveBeenCalledWith("cards.archived_at", null);
    expect(insert.insert).toHaveBeenCalledWith({
      id: ITEM,
      checklist_id: LIST,
      content: "Testar",
      position: 0,
      done_at: null,
    });
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("avisa quando o checklist não existe mais", async () => {
    mockCreate(null);
    expect(await run("createItem")).toEqual({ error: LIST_NOT_FOUND });
  });

  it("trata checklist excluído entre a leitura e a gravação", async () => {
    mockCreate({ id: LIST, checklist_items: [] }, { data: null, error: { code: "23503" } });
    expect(await run("createItem")).toEqual({ error: LIST_NOT_FOUND });
  });

  it("repetir depois de perder a resposta não duplica", async () => {
    mockCreate({ id: LIST, checklist_items: [{ id: ITEM, position: 7 }] });

    expect(await run("createItem")).toEqual({ ok: true, position: 7 });
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });
});

describe("createItems", () => {
  const items = [
    { itemId: ITEM, content: " Testar ", done: false },
    { itemId: OTHER, content: "Revisar", done: true },
  ];

  it("grava todos num insert só, no fim e na ordem, e atualiza o quadro", async () => {
    vi.useFakeTimers({ now: new Date(NOW) });
    const { read, insert } = mockCreate({ id: LIST, checklist_items: [{ id: CARD, position: 4 }] });

    expect(await run("createItems", { items })).toEqual({ ok: true, position: 5 });
    expect(read.eq).toHaveBeenCalledWith("cards.board_id", BOARD);
    expect(read.is).toHaveBeenCalledWith("cards.archived_at", null);
    expect(insert.insert).toHaveBeenCalledExactlyOnceWith([
      { id: ITEM, checklist_id: LIST, content: "Testar", position: 5, done_at: null },
      { id: OTHER, checklist_id: LIST, content: "Revisar", position: 6, done_at: NOW },
    ]);
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
    vi.useRealTimers();
  });

  it("repetir não duplica, mesmo que um deles já tenha sido excluído", async () => {
    mockCreate({ id: LIST, checklist_items: [{ id: OTHER, position: 6 }] });

    expect(await run("createItems", { items })).toEqual({ ok: true, position: 5 });
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("avisa quando o checklist não existe mais, antes ou durante a gravação", async () => {
    mockCreate(null);
    expect(await run("createItems")).toEqual({ error: LIST_NOT_FOUND });

    mockCreate({ id: LIST, checklist_items: [] }, { data: null, error: { code: "23503" } });
    expect(await run("createItems")).toEqual({ error: LIST_NOT_FOUND });
  });

  it.each([
    ["lista vazia", []],
    ["mais de 100 itens", Array(101).fill(items[0])],
    ["um item sem texto", [items[0], { ...items[1], content: " " }]],
    ["um item longo demais", [{ ...items[0], content: "a".repeat(301) }]],
    ["id inválido", [{ ...items[0], itemId: "x" }]],
  ])("recusa %s sem chamar o banco", async (_, invalidItems) => {
    expect(await run("createItems", { items: invalidItems })).toEqual({ error: GENERIC });
    expect(supabase.from).not.toHaveBeenCalled();
  });
});

describe("restoreItem", () => {
  it("devolve o item no mesmo lugar e marcado, com a data do servidor", async () => {
    vi.useFakeTimers({ now: new Date(NOW) });
    const { insert } = mockCreate({ id: LIST, checklist_items: [{ id: OTHER, position: 9 }] });

    expect(await run("restoreItem")).toEqual({ ok: true, position: 2 });
    expect(insert.insert).toHaveBeenCalledWith(
      expect.objectContaining({ id: ITEM, position: 2, done_at: NOW }),
    );
    vi.useRealTimers();
  });

  it("devolve desmarcado o que estava desmarcado", async () => {
    const { insert } = mockCreate({ id: LIST, checklist_items: [] });

    await run("restoreItem", { done: false });
    expect(insert.insert).toHaveBeenCalledWith(expect.objectContaining({ done_at: null }));
  });
});

describe("alterar", () => {
  it.each([
    ["renameChecklist", { title: "Publicar" }, LIST, LIST_NOT_FOUND],
    ["updateItem", { content: "Testar" }, ITEM, ITEM_NOT_FOUND],
  ])("%s grava só o texto e avisa se não encontrar", async (name, row, id, notFound) => {
    expect(await run(name)).toEqual({ ok: true });
    expect(query.update).toHaveBeenCalledWith(row);
    expect(query.eq).toHaveBeenCalledWith("id", id);

    query.result = { data: [], error: null };
    expect(await run(name)).toEqual({ error: notFound });
  });

  it("marca com a data do servidor, desmarca e atualiza o quadro", async () => {
    vi.useFakeTimers({ now: new Date(NOW) });

    expect(await run("setItemDone")).toEqual({ ok: true });
    expect(query.update).toHaveBeenLastCalledWith({ done_at: NOW });
    expect(query.eq).toHaveBeenCalledWith("checklist_id", LIST);
    expect(await run("setItemDone", { done: false })).toEqual({ ok: true });
    expect(query.update).toHaveBeenLastCalledWith({ done_at: null });
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
    vi.useRealTimers();
  });

  it("marcar item que não existe mais avisa e não atualiza o quadro", async () => {
    query.result = { data: [], error: null };
    expect(await run("setItemDone")).toEqual({ error: ITEM_NOT_FOUND });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("excluir", () => {
  it.each([
    ["deleteChecklist", LIST],
    ["deleteItem", ITEM],
  ])("%s apaga, atualiza o quadro e pode ser repetido", async (name, id) => {
    query.result = { data: null, error: null };

    expect(await run(name)).toEqual({ ok: true });
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith("id", id);
    expect(await run(name)).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });
});

describe("copyChecklists", () => {
  const SOURCE_A = "66666666-8c1a-4e7b-9a43-2f0d6c1e9b10";
  const SOURCE_B = "77777777-8c1a-4e7b-9a43-2f0d6c1e9b10";
  const COPY_A = "88888888-8c1a-4e7b-9a43-2f0d6c1e9b10";
  const COPY_B = "99999999-8c1a-4e7b-9a43-2f0d6c1e9b10";
  const INPUT = {
    boardId: BOARD,
    cardId: CARD,
    copies: [
      { sourceId: SOURCE_B, checklistId: COPY_B },
      { sourceId: SOURCE_A, checklistId: COPY_A },
    ],
  };
  const SOURCES = [
    {
      id: SOURCE_B,
      title: "Publicar",
      position: 1,
      checklist_items: [{ id: ITEM, content: "Domínio", position: 0 }],
    },
    {
      id: SOURCE_A,
      title: "Briefing",
      position: 0,
      checklist_items: [
        { id: OTHER, content: "Textos", position: 5 },
        { id: LIST, content: "Logo", position: 2 },
      ],
    },
  ];
  const DB_ERROR = { data: null, error: { code: "PGRST000", message: "detalhe" } };
  const DONE = { data: null, error: null };

  // Ordem das consultas: card, origens, checklists, itens e, se falhar, a limpeza.
  function mockCopy({ card = { id: CARD, checklists: [] }, sources = SOURCES, writes = [] } = {}) {
    const results = [{ data: card, error: null }, { data: sources, error: null }, ...writes];
    const queries = results.map((result) => fakeQuery(result));
    queries.forEach((entry) => supabase.from.mockReturnValueOnce(entry));
    return queries;
  }

  it("copia na ordem da origem, no fim do card e com tudo desmarcado", async () => {
    const [card, sources, lists, items] = mockCopy({
      card: { id: CARD, checklists: [{ id: LIST, position: 3, checklist_items: [] }] },
      writes: [DONE, DONE],
    });

    const result = await actions.copyChecklists(INPUT);

    expect(card.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(card.is).toHaveBeenCalledWith("archived_at", null);
    expect(sources.in).toHaveBeenCalledWith("id", [SOURCE_B, SOURCE_A]);
    expect(lists.insert).toHaveBeenCalledWith([
      { id: COPY_A, card_id: CARD, title: "Briefing", position: 4 },
      { id: COPY_B, card_id: CARD, title: "Publicar", position: 5 },
    ]);
    const id = expect.any(String);
    expect(items.insert).toHaveBeenCalledWith([
      { id, checklist_id: COPY_A, content: "Logo", position: 0 },
      { id, checklist_id: COPY_A, content: "Textos", position: 1 },
      { id, checklist_id: COPY_B, content: "Domínio", position: 0 },
    ]);
    expect(result.ok).toBe(true);
    expect(result.checklists[0]).toEqual({
      id: COPY_A,
      title: "Briefing",
      position: 4,
      items: [
        { id, content: "Logo", position: 0, done: false },
        { id, content: "Textos", position: 1, done: false },
      ],
    });
    // Itens novos: nenhum id da origem é reaproveitado.
    expect(items.insert.mock.calls[0][0].map((row) => row.id)).not.toContain(LIST);
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("se os itens falharem, apaga os checklists criados e oferece nova tentativa", async () => {
    const [, , , , cleanup] = mockCopy({ writes: [DONE, DB_ERROR, DONE] });

    expect(await actions.copyChecklists(INPUT)).toEqual({ error: GENERIC, canRetry: true });
    expect(cleanup.delete).toHaveBeenCalled();
    expect(cleanup.in).toHaveBeenCalledWith("id", [COPY_A, COPY_B]);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("repetir não duplica o que já entrou e completa o que ficou sem itens", async () => {
    const [, , items] = mockCopy({
      card: {
        id: CARD,
        checklists: [
          {
            id: COPY_A,
            position: 0,
            checklist_items: [{ id: OTHER, content: "Logo", position: 0, done_at: NOW }],
          },
          { id: COPY_B, position: 1, checklist_items: [] },
        ],
      },
      writes: [DONE],
    });

    const result = await actions.copyChecklists(INPUT);

    expect(supabase.from).toHaveBeenCalledTimes(3);
    expect(items.insert).toHaveBeenCalledWith([
      { id: expect.any(String), checklist_id: COPY_B, content: "Domínio", position: 0 },
    ]);
    expect(result.checklists[0].items).toEqual([
      { id: OTHER, content: "Logo", position: 0, done: true },
    ]);
  });

  it("não grava nada se o card de destino ou uma das origens não existe mais", async () => {
    mockCopy({ card: null });
    expect(await actions.copyChecklists(INPUT)).toEqual({ error: CARD_NOT_FOUND });

    mockCopy({ sources: [SOURCES[0]] });
    expect(await actions.copyChecklists(INPUT)).toEqual({
      error: "Um dos checklists escolhidos não existe mais. Escolha o card de novo.",
    });
    expect(supabase.from).toHaveBeenCalledTimes(4);
  });

  it("falha na leitura não grava nada", async () => {
    query.result = DB_ERROR;

    expect(await actions.copyChecklists(INPUT)).toEqual({ error: GENERIC, canRetry: true });
    expect(supabase.from).toHaveBeenCalledTimes(2);
  });

  it("exige sessão e recusa entrada inválida sem chamar o banco", async () => {
    expect(await actions.copyChecklists({ ...INPUT, copies: [] })).toEqual({ error: GENERIC });
    expect(await actions.copyChecklists({ ...INPUT, cardId: "x" })).toEqual({
      error: CARD_NOT_FOUND,
    });
    expect(await actions.copyChecklists({ ...INPUT, user_id: OTHER })).toEqual({ error: GENERIC });

    requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));
    await expect(actions.copyChecklists(INPUT)).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(supabase.from).not.toHaveBeenCalled();
  });
});
