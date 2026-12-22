// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";
import { getCardParts } from "./cards";

const IDS = { boardId: "b1", cardId: "k1" };
let query;
let supabase;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  query = fakeQuery({ data: null, error: null });
  supabase = { from: vi.fn(() => query) };
});

it("traz os checklists e os itens em ordem, só do card ativo deste quadro", async () => {
  query.result = {
    data: {
      id: "k1",
      checklists: [
        { id: "l2", title: "Depois", position: 1, checklist_items: [] },
        {
          id: "l1",
          title: "Antes",
          position: 0,
          checklist_items: [
            { id: "i3", content: "C", position: 1, done_at: null },
            { id: "i2", content: "B", position: 1, done_at: "2026-12-22T15:00:00Z" },
            { id: "i1", content: "A", position: 0, done_at: null },
          ],
        },
      ],
    },
    error: null,
  };
  query.result.data.comments = [
    {
      id: "m2",
      body: "Novo",
      created_at: "2026-12-22T10:00:00Z",
      updated_at: "2026-12-22T11:00:00Z",
    },
    {
      id: "m1",
      body: "Velho",
      created_at: "2026-12-21T10:00:00Z",
      updated_at: "2026-12-21T10:00:00Z",
    },
  ];

  expect(await getCardParts(supabase, IDS)).toEqual({
    checklists: [
      {
        id: "l1",
        title: "Antes",
        position: 0,
        items: [
          { id: "i1", content: "A", position: 0, done: false },
          { id: "i2", content: "B", position: 1, done: true },
          { id: "i3", content: "C", position: 1, done: false },
        ],
      },
      { id: "l2", title: "Depois", position: 1, items: [] },
    ],
    comments: [
      { id: "m2", body: "Novo", createdAt: "2026-12-22T10:00:00Z", edited: true },
      { id: "m1", body: "Velho", createdAt: "2026-12-21T10:00:00Z", edited: false },
    ],
  });
  expect(query.order).toHaveBeenCalledWith("created_at", {
    referencedTable: "comments",
    ascending: false,
  });
  expect(query.eq).toHaveBeenCalledWith("id", "k1");
  expect(query.eq).toHaveBeenCalledWith("board_id", "b1");
  expect(query.is).toHaveBeenCalledWith("archived_at", null);
});

it("devolve null quando o card não existe, está arquivado ou é de outra pessoa", async () => {
  expect(await getCardParts(supabase, IDS)).toBeNull();
});

it("falha registrando só o código", async () => {
  query.result = { data: null, error: { code: "PGRST000", message: "detalhe" } };

  await expect(getCardParts(supabase, IDS)).rejects.toThrow("Não foi possível carregar o card.");
  expect(console.error).toHaveBeenCalledWith("Falha ao abrir card", { code: "PGRST000" });
});
