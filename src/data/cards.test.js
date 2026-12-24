// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBucket, fakeQuery } from "@/test-utils/fakeSupabase";
import { getCardParts, listChecklistSources } from "./cards";

const IDS = { boardId: "b1", cardId: "k1" };
let query;
let supabase;
let bucket;

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  query = fakeQuery({ data: null, error: null });
  bucket = fakeBucket();
  supabase = { from: vi.fn(() => query), storage: { from: vi.fn(() => bucket) } };
});

it("abre o card mesmo sem conseguir os links das imagens", async () => {
  const attachments = [{ id: "a1", path: "u/k1/a1.png", file_name: "a.png", created_at: "x" }];
  query.result = { data: { id: "k1", checklists: [], comments: [], attachments }, error: null };
  bucket.createSignedUrls.mockResolvedValue({ data: null, error: { code: "storage_down" } });

  expect((await getCardParts(supabase, IDS)).images).toEqual([
    { id: "a1", name: "a.png", createdAt: "x", url: null },
  ]);
  expect(console.error).toHaveBeenCalledWith(expect.any(String), { code: "storage_down" });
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
  query.result.data.attachments = [
    { id: "a1", path: "u/k1/a1.png", file_name: "pix.png", created_at: "2026-12-22T09:00:00Z" },
    { id: "a2", path: "u/k1/a2.png", file_name: "some.png", created_at: "2026-12-22T09:30:00Z" },
  ];
  bucket.files.add("u/k1/a1.png");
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
    images: [
      {
        id: "a1",
        name: "pix.png",
        createdAt: "2026-12-22T09:00:00Z",
        url: "https://storage.test/u/k1/a1.png",
      },
      // Sem arquivo no Storage: aparece sem link, e não some da lista.
      { id: "a2", name: "some.png", createdAt: "2026-12-22T09:30:00Z", url: null },
    ],
  });
  expect(bucket.createSignedUrls).toHaveBeenCalledWith(["u/k1/a1.png", "u/k1/a2.png"], 3600);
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

describe("listChecklistSources", () => {
  const source = (id, fields) => ({
    id,
    title: "Site",
    archived_at: null,
    boards: { name: "Loja", archived_at: null },
    checklists: [
      { id: "l2", title: "Depois", position: 1, checklist_items: [] },
      { id: "l1", title: "Antes", position: 0, checklist_items: [{ count: 7 }] },
    ],
    ...fields,
  });

  it("traz os outros cards com checklist e marca os arquivados, pelo card ou pelo quadro", async () => {
    query.result = {
      data: [
        source("k2"),
        source("k3", { archived_at: "2026-12-22T10:00:00Z" }),
        source("k4", { boards: { name: "Velho", archived_at: "2026-12-22T10:00:00Z" } }),
      ],
      error: null,
    };

    const { cards, hasMore } = await listChecklistSources(supabase, { cardId: "k1" });
    expect(hasMore).toBe(false);
    expect(cards[0]).toEqual({
      id: "k2",
      title: "Site",
      boardName: "Loja",
      archived: false,
      checklists: [
        { id: "l1", title: "Antes", itemCount: 7 },
        { id: "l2", title: "Depois", itemCount: 0 },
      ],
    });
    expect(cards.map((card) => card.archived)).toEqual([false, true, true]);
    expect(query.neq).toHaveBeenCalledWith("id", "k1");
  });

  it("avisa quando há mais cards que o limite", async () => {
    query.result = { data: Array.from({ length: 301 }, (_, i) => source(`k${i}`)), error: null };

    const { cards, hasMore } = await listChecklistSources(supabase, { cardId: "k1" });
    expect(cards).toHaveLength(300);
    expect(hasMore).toBe(true);
  });

  it("falha registrando só o código", async () => {
    query.result = { data: null, error: { code: "PGRST000", message: "detalhe" } };

    await expect(listChecklistSources(supabase, { cardId: "k1" })).rejects.toThrow(
      "Não foi possível carregar os cards.",
    );
    expect(console.error).toHaveBeenCalledWith(expect.any(String), { code: "PGRST000" });
  });
});
