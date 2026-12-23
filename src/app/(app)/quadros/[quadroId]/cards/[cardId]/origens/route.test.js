// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const BOARD = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";
const CARD = "22222222-8c1a-4e7b-9a43-2f0d6c1e9b10";
const requireUser = vi.fn();
const listChecklistSources = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));
vi.mock("@/data/cards", () => ({
  listChecklistSources: (...args) => listChecklistSources(...args),
}));

const { GET } = await import("./route");
const get = (params) =>
  GET(new Request("http://localhost/"), {
    params: Promise.resolve({ quadroId: BOARD, cardId: CARD, ...params }),
  });

beforeEach(() => {
  vi.resetAllMocks();
  requireUser.mockResolvedValue({ supabase: "cliente" });
  listChecklistSources.mockResolvedValue({ cards: [], hasMore: false });
});

it("devolve os cards e proíbe guardar em cache", async () => {
  const response = await get();

  expect(await response.json()).toEqual({ cards: [], hasMore: false });
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(listChecklistSources).toHaveBeenCalledWith("cliente", { boardId: BOARD, cardId: CARD });
});

it("leva ao login, sem ler nada, quando não há sessão", async () => {
  requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

  await expect(get()).rejects.toThrow("NEXT_REDIRECT:/login");
  expect(listChecklistSources).not.toHaveBeenCalled();
});

it("responde 404 para id inválido e 500 sem detalhe quando a leitura falha", async () => {
  expect((await get({ cardId: "x" })).status).toBe(404);
  expect(listChecklistSources).not.toHaveBeenCalled();

  listChecklistSources.mockRejectedValue(new Error("detalhe interno"));
  const response = await get();
  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("detalhe");
});
