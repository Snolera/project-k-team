// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";

const BOARD = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";
const COLUMN = "11111111-8c1a-4e7b-9a43-2f0d6c1e9b10";
const CARD = "22222222-8c1a-4e7b-9a43-2f0d6c1e9b10";
const PATH = `/quadros/${BOARD}`;
const GENERIC = "Não foi possível salvar agora. Tente de novo.";
const CARD_NOT_FOUND = "Card não encontrado. Ele pode ter sido arquivado ou apagado.";
const COLUMN_NOT_FOUND = "Coluna não encontrada. Atualize a página.";

const supabase = { from: vi.fn(), rpc: vi.fn() };
const requireUser = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { revalidatePath } = await import("next/cache");
const { createCard, updateCard } = await import("./cards");

let query;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireUser.mockResolvedValue({ supabase, userId: "user-1" });
  supabase.rpc.mockResolvedValue({ data: CARD, error: null });
  query = fakeQuery({ data: [{ id: CARD }], error: null });
  supabase.from.mockReturnValue(query);
});

it.each([
  ["createCard", () => createCard({ boardId: BOARD, columnId: COLUMN, title: "Pix" })],
  ["updateCard", () => updateCard({ boardId: BOARD, cardId: CARD, title: "Pix" })],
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
