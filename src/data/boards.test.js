// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";
import { getBoard, listBoards } from "./boards";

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

describe("getBoard", () => {
  let boardQuery;
  let cardsQuery;

  beforeEach(() => {
    boardQuery = fakeQuery({
      data: {
        id: "b1",
        name: "Loja",
        context: "venda",
        board_columns: [
          { id: "c2", name: "Banco Dev", position: 1, cards: [{ count: 1 }] },
          { id: "c1", name: "Em Produção", position: 0, cards: [{ count: 2 }] },
        ],
      },
      error: null,
    });
    cardsQuery = fakeQuery({
      data: [
        {
          id: "k1",
          column_id: "c1",
          title: "Pix",
          description: null,
          priority: "alta",
          created_at: "2026-12-19T10:00:00Z",
          due_date: "2026-12-30",
          completed_at: null,
          checklists: [
            { checklist_items: [{ done_at: "2026-12-20T10:00:00Z" }, { done_at: null }] },
            { checklist_items: [{ done_at: null }] },
          ],
          attachments: [{ count: 2 }],
        },
      ],
      error: null,
    });
    supabase.from = vi.fn((table) => (table === "boards" ? boardQuery : cardsQuery));
  });

  it("devolve as colunas em ordem, com os cards ativos e o total que inclui arquivados", async () => {
    const board = await getBoard(supabase, "b1");

    expect(board).toEqual({
      id: "b1",
      name: "Loja",
      context: "venda",
      columns: [
        {
          id: "c1",
          name: "Em Produção",
          totalCards: 2,
          cards: [
            {
              id: "k1",
              title: "Pix",
              description: "",
              priority: "alta",
              dueDate: "2026-12-30",
              completedAt: null,
              createdAt: "2026-12-19T10:00:00Z",
              checklistDone: 1,
              checklistTotal: 3,
              imageCount: 2,
            },
          ],
        },
        { id: "c2", name: "Banco Dev", totalCards: 1, cards: [] },
      ],
    });
    expect(boardQuery.eq).toHaveBeenCalledWith("id", "b1");
    expect(boardQuery.is).toHaveBeenCalledWith("archived_at", null);
    expect(cardsQuery.eq).toHaveBeenCalledWith("board_id", "b1");
    expect(cardsQuery.is).toHaveBeenCalledWith("archived_at", null);
  });

  it("devolve null quando o quadro não existe ou é de outra pessoa", async () => {
    boardQuery.result = { data: null, error: null };
    cardsQuery.result = { data: [], error: null };

    expect(await getBoard(supabase, "b1")).toBeNull();
  });

  it("lança erro genérico quando qualquer consulta falha", async () => {
    cardsQuery.result = { data: null, error: { code: "PGRST000", message: "detalhe" } };

    await expect(getBoard(supabase, "b1")).rejects.toThrow("Não foi possível carregar o quadro.");
    expect(console.error).toHaveBeenCalledWith("Falha ao abrir quadro", { code: "PGRST000" });
  });
});
