// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";

const BOARD = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";
const A = "11111111-8c1a-4e7b-9a43-2f0d6c1e9b10";
const B = "22222222-8c1a-4e7b-9a43-2f0d6c1e9b10";
const C = "33333333-8c1a-4e7b-9a43-2f0d6c1e9b10";
const PATH = `/quadros/${BOARD}`;
const GENERIC = "Não foi possível salvar agora. Tente de novo.";
const NOT_FOUND = "Coluna não encontrada. Atualize a página.";

const supabase = { from: vi.fn(), rpc: vi.fn() };
const requireUser = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { revalidatePath } = await import("next/cache");
const { createColumn, deleteColumn, moveColumn, renameColumn } = await import("./columns");

function form(fields) {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.set(key, value));
  return data;
}

// Cada chamada a from() recebe a próxima consulta da lista.
function useQueries(...results) {
  const queries = results.map((result) => fakeQuery({ data: null, error: null, ...result }));
  queries.forEach((query) => supabase.from.mockReturnValueOnce(query));
  return queries;
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireUser.mockResolvedValue({ supabase, userId: "user-1" });
  supabase.rpc.mockResolvedValue({ data: null, error: null });
});

it.each([
  ["createColumn", () => createColumn(null, form({ boardId: BOARD, name: "X" }))],
  ["renameColumn", () => renameColumn(null, form({ boardId: BOARD, columnId: A, name: "X" }))],
  ["moveColumn", () => moveColumn({ boardId: BOARD, columnId: A, direction: "left" })],
  ["deleteColumn", () => deleteColumn({ boardId: BOARD, columnId: A })],
])("%s leva ao login, sem tocar no banco, quando não há sessão", async (_name, run) => {
  requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

  await expect(run()).rejects.toThrow("NEXT_REDIRECT:/login");
  expect(supabase.from).not.toHaveBeenCalled();
  expect(supabase.rpc).not.toHaveBeenCalled();
});

describe("createColumn", () => {
  it("devolve o erro do nome sem chamar o banco", async () => {
    const state = await createColumn(null, form({ boardId: BOARD, name: "  " }));

    expect(state.fieldErrors).toEqual({ name: ["Digite o nome da coluna"] });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("cria no fim do quadro e devolve o id", async () => {
    const [, insert] = useQueries({ data: [{ position: 2 }] }, { data: [{ id: A }] });

    const state = await createColumn(null, form({ boardId: BOARD, name: " Em revisão " }));

    expect(insert.insert).toHaveBeenCalledWith({
      board_id: BOARD,
      name: "Em revisão",
      position: 3,
    });
    expect(state).toEqual({ ok: true, columnId: A });
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("começa na posição 0 num quadro sem colunas", async () => {
    const [, insert] = useQueries({ data: [] }, { data: [{ id: A }] });

    await createColumn(null, form({ boardId: BOARD, name: "Nova" }));

    expect(insert.insert).toHaveBeenCalledWith(expect.objectContaining({ position: 0 }));
  });

  it("responde 'quadro não encontrado' quando o quadro é de outra pessoa", async () => {
    useQueries({ data: [] }, { error: { code: "23503" } });

    const state = await createColumn(null, form({ boardId: BOARD, name: "Nova" }));

    expect(state.error).toBe("Quadro não encontrado. Atualize a página.");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("mantém o texto e registra só o código quando o banco falha", async () => {
    useQueries({ error: { code: "PGRST000", message: "detalhe" } });

    const state = await createColumn(null, form({ boardId: BOARD, name: "Nova" }));

    expect(state.error).toBe(GENERIC);
    expect(state.values.name).toBe("Nova");
    expect(console.error).toHaveBeenCalledWith("Falha ao criar coluna", { code: "PGRST000" });
  });
});

describe("renameColumn", () => {
  it("recusa nome longo demais", async () => {
    const state = await renameColumn(
      null,
      form({ boardId: BOARD, columnId: A, name: "a".repeat(61) }),
    );

    expect(state.fieldErrors).toEqual({ name: ["Use até 60 caracteres"] });
  });

  it("renomeia só a coluna pedida, dentro do quadro", async () => {
    const [query] = useQueries({ data: [{ id: A }] });

    const state = await renameColumn(null, form({ boardId: BOARD, columnId: A, name: " Feito " }));

    expect(query.update).toHaveBeenCalledWith({ name: "Feito" });
    expect(query.eq).toHaveBeenCalledWith("id", A);
    expect(query.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(state).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("responde 'não encontrada' para id inválido e quando nenhuma linha muda", async () => {
    const bad = await renameColumn(null, form({ boardId: BOARD, columnId: "x", name: "Feito" }));
    expect(bad.error).toBe(NOT_FOUND);

    useQueries({ data: [] });
    const gone = await renameColumn(null, form({ boardId: BOARD, columnId: A, name: "Feito" }));
    expect(gone.error).toBe(NOT_FOUND);
  });
});

describe("moveColumn", () => {
  const ORDER = [{ id: A }, { id: B }, { id: C }];

  it.each([
    ["left", [B, A, C]],
    ["right", [A, C, B]],
  ])("troca com a vizinha (%s) e grava a ordem inteira", async (direction, expected) => {
    useQueries({ data: ORDER });

    const state = await moveColumn({ boardId: BOARD, columnId: B, direction });

    expect(supabase.rpc).toHaveBeenCalledWith("reorder_columns", {
      p_board_id: BOARD,
      p_column_ids: expected,
    });
    expect(state).toEqual({ ok: true });
    expect(revalidatePath).toHaveBeenCalledWith(PATH);
  });

  it("não grava nada quando a coluna já está na ponta", async () => {
    useQueries({ data: ORDER });

    const state = await moveColumn({ boardId: BOARD, columnId: A, direction: "left" });

    expect(state).toEqual({ ok: true });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("responde 'não encontrada' para coluna de fora do quadro e direção inválida", async () => {
    useQueries({ data: [{ id: B }] });

    expect((await moveColumn({ boardId: BOARD, columnId: A, direction: "left" })).error).toBe(
      NOT_FOUND,
    );
    expect((await moveColumn({ boardId: BOARD, columnId: A, direction: "up" })).error).toBe(
      NOT_FOUND,
    );
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("permite tentar de novo quando o banco falha", async () => {
    useQueries({ data: ORDER });
    supabase.rpc.mockResolvedValue({ error: { code: "PGRST000" } });

    const state = await moveColumn({ boardId: BOARD, columnId: B, direction: "left" });

    expect(state).toEqual({ error: GENERIC, canRetry: true });
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("deleteColumn", () => {
  it("exclui só a coluna pedida, dentro do quadro", async () => {
    const [query] = useQueries({ data: [{ id: A }] });

    const state = await deleteColumn({ boardId: BOARD, columnId: A });

    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith("id", A);
    expect(query.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(state).toEqual({ ok: true });
  });

  it("explica quando o banco recusa porque há cards (RN06), sem oferecer nova tentativa", async () => {
    useQueries({ error: { code: "23503" } });

    const state = await deleteColumn({ boardId: BOARD, columnId: A });

    expect(state).toEqual({
      error: "Esta coluna tem cards e não pode ser excluída. Atualize a página.",
    });
  });

  it("responde 'não encontrada' quando nenhuma linha é apagada", async () => {
    useQueries({ data: [] });

    expect((await deleteColumn({ boardId: BOARD, columnId: A })).error).toBe(NOT_FOUND);
  });
});
