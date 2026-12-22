// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = { getClaims: vi.fn() };
const client = { auth };
vi.mock("./server", () => ({ createClient: vi.fn(async () => client) }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

const { requireUser } = await import("./auth");

beforeEach(() => {
  vi.clearAllMocks();
});

describe("requireUser", () => {
  it("devolve o id do usuário e o cliente quando há sessão válida", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } }, error: null });

    await expect(requireUser()).resolves.toEqual({ supabase: client, userId: "user-1" });
  });

  it("leva ao login quando não há sessão", async () => {
    auth.getClaims.mockResolvedValue({ data: null, error: null });

    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT:/login");
  });

  it("leva ao login quando o token é inválido", async () => {
    auth.getClaims.mockResolvedValue({ data: null, error: { code: "bad_jwt" } });

    await expect(requireUser()).rejects.toThrow("NEXT_REDIRECT:/login");
  });
});
