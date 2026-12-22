// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";
import { listBoards } from "./boards";

let query;
let supabase;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  query = fakeQuery({ data: [], error: null });
  supabase = { from: vi.fn(() => query) };
});

describe("listBoards", () => {
  it("lista os quadros ativos, do mais novo ao mais antigo, com a contagem de cards ativos", async () => {
    query.result = {
      data: [
        { id: "b1", name: "Loja", context: "venda", cards: [{ count: 3 }] },
        { id: "b2", name: "Curso", context: "estudo", cards: [{ count: 0 }] },
      ],
      error: null,
    };

    const boards = await listBoards(supabase);

    expect(boards).toEqual([
      { id: "b1", name: "Loja", context: "venda", cardCount: 3 },
      { id: "b2", name: "Curso", context: "estudo", cardCount: 0 },
    ]);
    expect(supabase.from).toHaveBeenCalledWith("boards");
    expect(query.select).toHaveBeenCalledWith("id, name, context, cards(count)");
    expect(query.is).toHaveBeenCalledWith("archived_at", null);
    expect(query.is).toHaveBeenCalledWith("cards.archived_at", null);
    expect(query.order).toHaveBeenCalledWith("created_at", { ascending: false });
    expect(query.eq).not.toHaveBeenCalled();
  });

  it("filtra pelo contexto quando ele é informado", async () => {
    await listBoards(supabase, { context: "venda" });

    expect(query.eq).toHaveBeenCalledWith("context", "venda");
  });

  it("conta zero quando o quadro vem sem a contagem", async () => {
    query.result = { data: [{ id: "b1", name: "Loja", context: "venda", cards: [] }], error: null };

    const [board] = await listBoards(supabase);

    expect(board.cardCount).toBe(0);
  });

  it("lança erro genérico e registra só o código quando o banco falha", async () => {
    query.result = { data: null, error: { code: "PGRST000", message: "detalhe interno" } };

    await expect(listBoards(supabase)).rejects.toThrow("Não foi possível carregar os quadros.");
    expect(console.error).toHaveBeenCalledWith("Falha ao listar quadros", { code: "PGRST000" });
  });
});
