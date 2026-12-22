// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";

const BOARD = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";
const CARD = "22222222-8c1a-4e7b-9a43-2f0d6c1e9b10";
const COMMENT = "33333333-8c1a-4e7b-9a43-2f0d6c1e9b10";
const CREATED = "2026-12-22T15:30:00.123456+00:00";
const GENERIC = "Não foi possível salvar agora. Tente de novo.";
const CARD_NOT_FOUND = "Card não encontrado. Ele pode ter sido arquivado ou apagado.";
const COMMENT_NOT_FOUND = "Comentário não encontrado. Ele pode ter sido excluído.";

const supabase = { from: vi.fn() };
const requireUser = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));

const actions = await import("./comments");

const ids = { cardId: CARD, commentId: COMMENT };
const INPUTS = {
  createComment: { ...ids, boardId: BOARD, body: "Testei o Pix" },
  updateComment: { ...ids, body: "Testei o Pix" },
  deleteComment: ids,
};
const names = Object.keys(INPUTS);
const run = (name, fields) => actions[name]({ ...INPUTS[name], ...fields });

let query;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireUser.mockResolvedValue({ supabase, userId: "user-1" });
  query = fakeQuery({ data: [{ id: COMMENT }], error: null });
  supabase.from.mockReturnValue(query);
});

// Criar faz duas consultas: lê o card e grava.
function mockCreate(card, insertResult = { data: { created_at: CREATED }, error: null }) {
  const read = fakeQuery({ data: card, error: null });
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
    expect(await run(name, { commentId: "x" })).toEqual({ error: COMMENT_NOT_FOUND });
    expect(await run(name, { cardId: "x" })).toEqual({ error: CARD_NOT_FOUND });
    expect(await run(name, { user_id: BOARD })).toEqual({ error: GENERIC });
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
  });
});

describe.each(["createComment", "updateComment"])("texto em %s", (name) => {
  it.each([
    ["vazio", " \n ", "Digite o comentário"],
    ["acima do limite", "a".repeat(5001), "Use até 5.000 caracteres no comentário"],
    ["ausente", undefined, "Digite o comentário"],
  ])("explica o texto %s", async (_caso, body, error) => {
    expect(await run(name, { body })).toEqual({ error });
    expect(supabase.from).not.toHaveBeenCalled();
  });
});

describe("createComment", () => {
  it("cria no card ativo deste quadro, com o id da tela e a data do servidor", async () => {
    const { read, insert } = mockCreate({ id: CARD, comments: [] });

    expect(await run("createComment", { body: " Linha 1\nLinha 2 " })).toEqual({
      ok: true,
      createdAt: CREATED,
    });
    expect(read.eq).toHaveBeenCalledWith("id", CARD);
    expect(read.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(read.is).toHaveBeenCalledWith("archived_at", null);
    expect(read.eq).toHaveBeenCalledWith("comments.id", COMMENT);
    expect(insert.insert).toHaveBeenCalledWith({
      id: COMMENT,
      card_id: CARD,
      body: "Linha 1\nLinha 2",
    });
  });

  it("não cria em card arquivado, apagado ou de outra pessoa", async () => {
    mockCreate(null);

    expect(await run("createComment")).toEqual({ error: CARD_NOT_FOUND });
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it("trata card apagado entre a leitura e a gravação", async () => {
    mockCreate({ id: CARD, comments: [] }, { data: null, error: { code: "23503" } });
    expect(await run("createComment")).toEqual({ error: CARD_NOT_FOUND });
  });

  it("repetir depois de perder a resposta não duplica", async () => {
    mockCreate({ id: CARD, comments: [{ id: COMMENT, created_at: CREATED }] });

    expect(await run("createComment")).toEqual({ ok: true, createdAt: CREATED });
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });
});

describe("updateComment", () => {
  it("troca só o texto, do comentário deste card", async () => {
    expect(await run("updateComment", { body: " Novo " })).toEqual({ ok: true });
    expect(query.update).toHaveBeenCalledWith({ body: "Novo" });
    expect(query.eq).toHaveBeenCalledWith("id", COMMENT);
    expect(query.eq).toHaveBeenCalledWith("card_id", CARD);
  });

  it("avisa quando nada foi alterado: excluído ou de outra pessoa", async () => {
    query.result = { data: [], error: null };
    expect(await run("updateComment")).toEqual({ error: COMMENT_NOT_FOUND });
  });
});

describe("deleteComment", () => {
  it("apaga só o comentário deste card, e repetir também dá certo", async () => {
    query.result = { data: null, error: null };

    expect(await run("deleteComment")).toEqual({ ok: true });
    expect(await run("deleteComment")).toEqual({ ok: true });
    expect(query.eq).toHaveBeenCalledWith("id", COMMENT);
    expect(query.eq).toHaveBeenCalledWith("card_id", CARD);
  });
});
