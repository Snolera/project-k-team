// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const BOARD = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";
const CARD = "22222222-8c1a-4e7b-9a43-2f0d6c1e9b10";
const requireUser = vi.fn();
const getCardParts = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));
vi.mock("@/data/cards", () => ({ getCardParts: (...args) => getCardParts(...args) }));

const { GET } = await import("./route");
const get = (params) =>
  GET(new Request("http://localhost/"), {
    params: Promise.resolve({ quadroId: BOARD, cardId: CARD, ...params }),
  });

beforeEach(() => {
  vi.resetAllMocks();
  requireUser.mockResolvedValue({ supabase: "cliente" });
  getCardParts.mockResolvedValue({ checklists: [] });
});

it("devolve as partes do card e proíbe guardar em cache", async () => {
  const response = await get();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ checklists: [] });
  expect(response.headers.get("cache-control")).toBe("private, no-store");
  expect(getCardParts).toHaveBeenCalledWith("cliente", { boardId: BOARD, cardId: CARD });
});

it("leva ao login, sem ler nada, quando não há sessão", async () => {
  requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

  await expect(get()).rejects.toThrow("NEXT_REDIRECT:/login");
  expect(getCardParts).not.toHaveBeenCalled();
});

it("responde 404 para id inválido, sem ler, e para card não encontrado", async () => {
  expect((await get({ cardId: "x" })).status).toBe(404);
  expect((await get({ quadroId: "x" })).status).toBe(404);
  expect(getCardParts).not.toHaveBeenCalled();

  getCardParts.mockResolvedValue(null);
  expect((await get()).status).toBe(404);
});

it("responde 500 sem detalhe quando a leitura falha", async () => {
  getCardParts.mockRejectedValue(new Error("detalhe interno"));
  const response = await get();

  expect(response.status).toBe(500);
  expect(await response.text()).not.toContain("detalhe");
});
