// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBucket, fakeQuery } from "@/test-utils/fakeSupabase";

const BOARD = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";
const COLUMN = "11111111-8c1a-4e7b-9a43-2f0d6c1e9b10";
const CARD = "22222222-8c1a-4e7b-9a43-2f0d6c1e9b10";
const PATH = `/quadros/${BOARD}`;
const GENERIC = "Não foi possível salvar agora. Tente de novo.";
const CARD_NOT_FOUND = "Card não encontrado. Ele pode ter sido arquivado ou apagado.";
const NOT_ARCHIVED = "Este card não está mais no arquivo. Atualize a página.";
const COLUMN_NOT_FOUND = "Coluna não encontrada. Atualize a página.";
const BOARD_UNAVAILABLE =
  "O quadro deste card está arquivado ou foi apagado. Restaure o quadro primeiro.";
const NOW = "2026-12-22T15:30:00.000Z";

const supabase = { from: vi.fn(), rpc: vi.fn(), storage: { from: vi.fn() } };
const requireUser = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { revalidatePath } = await import("next/cache");
const {
  archiveCard,
  createCard,
  deleteCard,
  moveCard,
  restoreCard,
  setCardCompleted,
  updateCard,
} = await import("./cards");

let query;
let bucket;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireUser.mockResolvedValue({ supabase, userId: "user-1" });
  supabase.rpc.mockResolvedValue({ data: CARD, error: null });
  query = fakeQuery({ data: [{ id: CARD }], error: null });
  supabase.from.mockReturnValue(query);
  bucket = fakeBucket([`user-1/${CARD}/print.png`, "user-1/outro/print.png"]);
  supabase.storage.from.mockReturnValue(bucket);
});

it.each([
  ["createCard", () => createCard({ boardId: BOARD, columnId: COLUMN, title: "Pix" })],
  ["updateCard", () => updateCard({ boardId: BOARD, cardId: CARD, title: "Pix" })],
  ["moveCard", () => moveCard({ boardId: BOARD, cardId: CARD, columnId: COLUMN })],
  ["setCardCompleted", () => setCardCompleted({ boardId: BOARD, cardId: CARD, completed: true })],
  ["archiveCard", () => archiveCard({ boardId: BOARD, cardId: CARD })],
  ["restoreCard", () => restoreCard({ boardId: BOARD, cardId: CARD })],
  ["deleteCard", () => deleteCard({ boardId: BOARD, cardId: CARD })],
])("%s leva ao login, sem tocar no banco, quando não há sessão", async (_name, run) => {
  requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

  await expect(run()).rejects.toThrow("NEXT_REDIRECT:/login");
  expect(supabase.from).not.toHaveBeenCalled();
  expect(supabase.rpc).not.toHaveBeenCalled();
});

describe("createCard", () => {
  const create = (fields) => createCard({ boardId: BOARD, columnId: COLUMN, title: "Pix", ...fields });

  it("cria na coluna, sem espaços nas pontas, e devolve o id", async () => {
    expect(await create({ title: "  Pix " })).toEqual({ ok: true, cardId: CARD });
    expect(supabase.rpc).toHaveBeenCalledWith("create_card", {
      p_column_id: COLUMN,
      p_title: "Pix",
    });
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it.each([
    ["só espaços", { title: "   " }, "Digite o título do card"],
    ["título longo", { title: "a".repeat(201) }, "Use até 200 caracteres no título"],
    ["coluna inválida", { columnId: "x" }, COLUMN_NOT_FOUND],
  ])("recusa %s sem chamar o banco", async (_name, fields, error) => {
    expect(await create(fields)).toEqual({ error });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("avisa quando a coluna foi excluída ou é de outra pessoa", async () => {
    supabase.rpc.mockResolvedValue({
      data: null,
      error: { code: "P0001", message: "column_not_found" },
    });

    expect(await create()).toEqual({ error: COLUMN_NOT_FOUND });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("oferece nova tentativa e registra só o código quando o banco falha", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: { code: "PGRST000", message: "detalhe" } });
    expect(await create()).toEqual({ error: GENERIC, canRetry: true });
    expect(console.error).toHaveBeenCalledWith("Falha ao criar card", { code: "PGRST000" });

    supabase.rpc.mockRejectedValue(new TypeError("fetch failed"));
    expect(await create()).toEqual({ error: GENERIC, canRetry: true });
  });
});

describe("updateCard", () => {
  const update = (fields) => updateCard({ boardId: BOARD, cardId: CARD, ...fields });

  it("grava só os campos enviados, no card ativo deste quadro", async () => {
    expect(await update({ title: " Boleto " })).toEqual({ ok: true });
    expect(query.update).toHaveBeenCalledWith({ title: "Boleto" });
    expect(query.eq).toHaveBeenCalledWith("id", CARD);
    expect(query.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(query.is).toHaveBeenCalledWith("archived_at", null);
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("grava descrição, prioridade e prazo", async () => {
    await update({ description: "Linha 1\nLinha 2", priority: "alta", dueDate: "2026-12-30" });

    expect(query.update).toHaveBeenCalledWith({
      description: "Linha 1\nLinha 2",
      priority: "alta",
      due_date: "2026-12-30",
    });
  });

  it("descrição e prazo vazios limpam o campo", async () => {
    await update({ description: "  ", dueDate: "" });

    expect(query.update).toHaveBeenCalledWith({ description: null, due_date: null });
  });

  it.each([
    ["título vazio", { title: " " }, "Digite o título do card"],
    ["descrição longa", { description: "a".repeat(301) }, "Use até 300 caracteres na descrição"],
    ["prioridade desconhecida", { priority: "urgente" }, "Escolha uma prioridade"],
    ["data que não existe", { dueDate: "2026-02-30" }, "Digite uma data válida"],
    ["id inválido", { cardId: "x", title: "Pix" }, CARD_NOT_FOUND],
    ["nenhum campo", {}, GENERIC],
    ["campo que esta action não altera", { title: "Pix", user_id: "outra" }, GENERIC],
  ])("recusa %s sem chamar o banco", async (_name, fields, error) => {
    expect(await update(fields)).toEqual({ error });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("avisa quando nenhum card muda (arquivado, apagado ou de outra pessoa)", async () => {
    query.result = { data: [], error: null };

    expect(await update({ title: "Pix" })).toEqual({ error: CARD_NOT_FOUND });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("oferece nova tentativa quando o banco falha", async () => {
    query.result = { data: null, error: { code: "PGRST000", message: "detalhe" } };

    expect(await update({ title: "Pix" })).toEqual({ error: GENERIC, canRetry: true });
    expect(console.error).toHaveBeenCalledWith("Falha ao salvar card", { code: "PGRST000" });
  });
});

describe("moveCard", () => {
  const move = (fields) => moveCard({ boardId: BOARD, cardId: CARD, columnId: COLUMN, ...fields });

  it("move para a posição pedida", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: null });

    expect(await move({ position: 0 })).toEqual({ ok: true });
    expect(supabase.rpc).toHaveBeenCalledWith("move_card", {
      p_card_id: CARD,
      p_column_id: COLUMN,
      p_position: 0,
    });
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("sem posição, pede ao banco o fim da coluna", async () => {
    expect(await move()).toEqual({ ok: true });
    expect(supabase.rpc).toHaveBeenCalledWith(
      "move_card",
      expect.objectContaining({ p_position: 2147483647 }),
    );
  });

  it.each([
    ["card inválido", { cardId: "x" }, CARD_NOT_FOUND],
    ["quadro inválido", { boardId: "x" }, CARD_NOT_FOUND],
    ["coluna inválida", { columnId: "x" }, COLUMN_NOT_FOUND],
    ["posição negativa", { position: -1 }, GENERIC],
    ["posição quebrada", { position: 1.5 }, GENERIC],
    ["posição maior que o inteiro do banco", { position: 2147483648 }, GENERIC],
    ["posição em texto", { position: "1" }, GENERIC],
  ])("recusa %s sem chamar o banco", async (_name, fields, error) => {
    expect(await move(fields)).toEqual({ error });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it.each([
    ["card_not_found", CARD_NOT_FOUND],
    ["column_not_found", COLUMN_NOT_FOUND],
  ])("explica o erro %s do banco", async (message, error) => {
    supabase.rpc.mockResolvedValue({ data: null, error: { code: "P0001", message } });

    expect(await move()).toEqual({ error });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("oferece nova tentativa quando o banco falha", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: { code: "PGRST000", message: "detalhe" } });
    expect(await move()).toEqual({ error: GENERIC, canRetry: true });
    expect(console.error).toHaveBeenCalledWith("Falha ao mover card", { code: "PGRST000" });

    supabase.rpc.mockRejectedValue(new TypeError("fetch failed"));
    expect(await move()).toEqual({ error: GENERIC, canRetry: true });
  });
});

describe("concluir, arquivar e restaurar", () => {
  const IDS = { boardId: BOARD, cardId: CARD };
  const complete = (fields) => setCardCompleted({ ...IDS, completed: true, ...fields });

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW));
  });
  afterEach(() => vi.useRealTimers());

  it("conclui com a data do servidor, sem mudar a coluna (RN05)", async () => {
    expect(await complete()).toEqual({ ok: true, completedAt: NOW });
    expect(query.update).toHaveBeenCalledWith({ completed_at: NOW });
    expect(query.eq).toHaveBeenCalledWith("id", CARD);
    expect(query.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(query.is).toHaveBeenCalledWith("archived_at", null);
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("desmarcar limpa a data", async () => {
    expect(await complete({ completed: false })).toEqual({ ok: true, completedAt: null });
    expect(query.update).toHaveBeenCalledWith({ completed_at: null });
  });

  it.each([
    ["valor que não é sim ou não", { completed: "false" }],
    ["data enviada pela tela", { completedAt: "2020-01-01" }],
  ])("recusa %s sem chamar o banco", async (_name, fields) => {
    expect(await complete(fields)).toEqual({ error: GENERIC });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("arquiva só um card ativo, sem mexer na posição", async () => {
    expect(await archiveCard(IDS)).toEqual({ ok: true });
    expect(query.update).toHaveBeenCalledWith({ archived_at: NOW });
    expect(query.eq).toHaveBeenCalledWith("id", CARD);
    expect(query.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(query.is).toHaveBeenCalledWith("archived_at", null);
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("apaga só um card arquivado deste quadro (RN07)", async () => {
    expect(await deleteCard(IDS)).toEqual({ ok: true });
    expect(query.delete).toHaveBeenCalledTimes(1);
    expect(query.eq).toHaveBeenCalledWith("id", CARD);
    expect(query.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(query.not).toHaveBeenCalledWith("archived_at", "is", null);
  });

  it.each([
    ["archiveCard", archiveCard],
    ["restoreCard", restoreCard],
    ["deleteCard", deleteCard],
  ])("%s atualiza o quadro, a lista de quadros e o arquivo", async (_name, run) => {
    await run(IDS);

    [PATH, "/quadros", "/arquivo"].forEach((path) =>
      expect(revalidatePath).toHaveBeenCalledWith(path),
    );
  });

  describe("deleteCard e os arquivos (RN08)", () => {
    it("apaga os arquivos do card antes do registro", async () => {
      query.delete.mockImplementation(() => {
        expect([...bucket.files]).toEqual(["user-1/outro/print.png"]);
        return query;
      });

      expect(await deleteCard(IDS)).toEqual({ ok: true });
      expect(query.delete).toHaveBeenCalledTimes(1);
    });

    it("não toca nos arquivos de um card fora do arquivo", async () => {
      query.result = { data: [], error: null };

      expect(await deleteCard(IDS)).toEqual({ error: NOT_ARCHIVED });
      expect(bucket.files.size).toBe(2);
      expect(query.delete).not.toHaveBeenCalled();
    });

    it("mantém o registro quando os arquivos não saem, e repetir termina", async () => {
      bucket.removeError = { code: "storage_down", message: "detalhe" };

      expect(await deleteCard(IDS)).toEqual({ error: GENERIC, canRetry: true });
      expect(query.delete).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalledWith("Falha ao apagar card", { code: "storage_down" });

      bucket.removeError = null;
      expect(await deleteCard(IDS)).toEqual({ ok: true });
    });
  });

  describe("restoreCard e o quadro", () => {
    let boards;

    beforeEach(() => {
      boards = fakeQuery({ data: { id: BOARD }, error: null });
      supabase.from.mockImplementation((table) => (table === "boards" ? boards : query));
    });

    it("restaura sem mexer na posição, e repetir o pedido não dá erro", async () => {
      expect(await restoreCard(IDS)).toEqual({ ok: true });
      expect(query.update).toHaveBeenCalledWith({ archived_at: null });
      expect(query.eq).toHaveBeenCalledWith("id", CARD);
      expect(query.eq).toHaveBeenCalledWith("board_id", BOARD);
      // Sem filtro de arquivado: um card já restaurado também conta como sucesso.
      expect(query.is).not.toHaveBeenCalled();
      expect(revalidatePath).toHaveBeenCalledWith(PATH);
    });

    it("não restaura card de quadro arquivado", async () => {
      boards.result = { data: null, error: null };

      expect(await restoreCard(IDS)).toEqual({ error: BOARD_UNAVAILABLE });
      expect(boards.eq).toHaveBeenCalledWith("id", BOARD);
      expect(boards.is).toHaveBeenCalledWith("archived_at", null);
      expect(query.update).not.toHaveBeenCalled();
    });

    it("não restaura quando a conferência do quadro falha", async () => {
      boards.result = { data: null, error: { code: "PGRST000", message: "detalhe" } };

      expect(await restoreCard(IDS)).toEqual({ error: GENERIC, canRetry: true });
      expect(query.update).not.toHaveBeenCalled();
    });
  });

  describe.each([
    ["setCardCompleted", complete, "Falha ao concluir card"],
    ["archiveCard", (fields) => archiveCard({ ...IDS, ...fields }), "Falha ao arquivar card"],
    ["restoreCard", (fields) => restoreCard({ ...IDS, ...fields }), "Falha ao restaurar card"],
    ["deleteCard", (fields) => deleteCard({ ...IDS, ...fields }), "Falha ao apagar card"],
  ])("%s", (name, run, logMessage) => {
    beforeEach(() => {
      const boards = fakeQuery({ data: { id: BOARD }, error: null });
      supabase.from.mockImplementation((table) => (table === "boards" ? boards : query));
    });

    it("recusa id inválido sem chamar o banco", async () => {
      expect(await run({ cardId: "x" })).toEqual({ error: CARD_NOT_FOUND });
      expect(await run({ boardId: "x" })).toEqual({ error: CARD_NOT_FOUND });
      expect(supabase.from).not.toHaveBeenCalled();
    });

    it("avisa quando nenhum card muda", async () => {
      query.result = { data: [], error: null };

      expect(await run()).toEqual({
        error: name === "deleteCard" ? NOT_ARCHIVED : CARD_NOT_FOUND,
      });
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    it("oferece nova tentativa quando o banco falha", async () => {
      query.result = { data: null, error: { code: "PGRST000", message: "detalhe" } };

      expect(await run()).toEqual({ error: GENERIC, canRetry: true });
      expect(console.error).toHaveBeenCalledWith(logMessage, { code: "PGRST000" });
    });
  });
});
