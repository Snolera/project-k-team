// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";
import { listArchivedBoards, listArchivedCards } from "./archive";

const DATE = "2026-12-22T15:00:00Z";
let query;
let supabase;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  query = fakeQuery({ data: [], count: 0, error: null });
  supabase = { from: vi.fn(() => query) };
});

it("lista os cards com a origem e diz se o quadro também está arquivado", async () => {
  const row = { archived_at: DATE, board_columns: { name: "Em Produção" } };
  query.result = {
    data: [
      { ...row, id: "k1", title: "Pix", boards: { id: "b1", name: "Loja", archived_at: null } },
      { ...row, id: "k2", title: "Aula", boards: { id: "b2", name: "Curso", archived_at: DATE } },
    ],
    count: 132,
    error: null,
  };

  const { items, total } = await listArchivedCards(supabase);

  expect(total).toBe(132);
  expect(items[0]).toEqual({
    id: "k1",
    title: "Pix",
    archivedAt: DATE,
    boardId: "b1",
    boardName: "Loja",
    boardArchived: false,
    columnName: "Em Produção",
  });
  expect(items[1].boardArchived).toBe(true);
  expect(supabase.from).toHaveBeenCalledWith("cards");
});

it("lista os quadros com a contagem de todos os cards", async () => {
  query.result = {
    data: [
      { id: "b1", name: "Loja", context: "venda", archived_at: DATE, cards: [{ count: 3 }] },
      { id: "b2", name: "Curso", context: "estudo", archived_at: DATE, cards: [] },
    ],
    count: 2,
    error: null,
  };

  expect(await listArchivedBoards(supabase)).toEqual({
    total: 2,
    items: [
      { id: "b1", name: "Loja", context: "venda", archivedAt: DATE, cardCount: 3 },
      { id: "b2", name: "Curso", context: "estudo", archivedAt: DATE, cardCount: 0 },
    ],
  });
  expect(query.is).not.toHaveBeenCalled();
});

describe.each([
  ["listArchivedCards", listArchivedCards, "Falha ao listar cards arquivados"],
  ["listArchivedBoards", listArchivedBoards, "Falha ao listar quadros arquivados"],
])("%s", (_name, list, logMessage) => {
  it("busca só arquivados, do mais recente ao mais antigo, até 100", async () => {
    await list(supabase);

    expect(query.not).toHaveBeenCalledWith("archived_at", "is", null);
    expect(query.order).toHaveBeenNthCalledWith(1, "archived_at", { ascending: false });
    expect(query.limit).toHaveBeenCalledWith(100);
    expect(query.select).toHaveBeenCalledWith(expect.any(String), { count: "exact" });
  });

  it("lança erro genérico e registra só o código quando o banco falha", async () => {
    query.result = { data: null, error: { code: "PGRST000", message: "detalhe interno" } };

    await expect(list(supabase)).rejects.toThrow("Não foi possível carregar o arquivo.");
    expect(console.error).toHaveBeenCalledWith(logMessage, { code: "PGRST000" });
  });
});
