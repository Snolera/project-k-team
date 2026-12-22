// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const auth = { signInWithPassword: vi.fn(), signOut: vi.fn() };
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => ({ auth })) }));

// O redirect do Next interrompe a função lançando um erro; aqui imitamos isso.
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

const { signIn, signOut } = await import("./auth");

function form(fields) {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.set(key, value));
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("signIn", () => {
  it("devolve o erro do campo sem chamar o Supabase quando o e-mail é inválido", async () => {
    const state = await signIn(null, form({ email: "ana@", password: "x" }));

    expect(state.fieldErrors.email).toEqual(["Digite um e-mail válido, como ana@exemplo.com"]);
    expect(state.email).toBe("ana@");
    expect(auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("usa uma mensagem única para credencial errada, sem dizer qual campo", async () => {
    auth.signInWithPassword.mockResolvedValue({
      error: { code: "invalid_credentials", status: 400 },
    });

    const state = await signIn(null, form({ email: "ana@exemplo.com", password: "errada" }));

    expect(state).toEqual({ error: "E-mail ou senha incorretos", email: "ana@exemplo.com" });
  });

  it("avisa quando o Supabase bloqueia por excesso de tentativas", async () => {
    auth.signInWithPassword.mockResolvedValue({
      error: { code: "over_request_rate_limit", status: 429 },
    });

    const state = await signIn(null, form({ email: "ana@exemplo.com", password: "x" }));

    expect(state.error).toBe("Muitas tentativas. Espere alguns minutos e tente de novo.");
  });

  it("mostra mensagem genérica em falha inesperada e não registra o e-mail no log", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: { code: "unexpected_failure", status: 500 } });

    const state = await signIn(null, form({ email: "ana@exemplo.com", password: "x" }));

    expect(state.error).toBe("Não foi possível entrar agora. Tente de novo em instantes.");
    expect(JSON.stringify(console.error.mock.calls)).not.toContain("ana@exemplo.com");
  });

  it("mostra mensagem genérica quando a chamada ao Supabase falha", async () => {
    auth.signInWithPassword.mockRejectedValue(new Error("fetch failed"));

    const state = await signIn(null, form({ email: "ana@exemplo.com", password: "x" }));

    expect(state.error).toBe("Não foi possível entrar agora. Tente de novo em instantes.");
  });

  it("entra e volta para a página pedida", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });

    await expect(
      signIn(null, form({ email: "ana@exemplo.com", password: "certa", next: "/quadros/1" })),
    ).rejects.toThrow("NEXT_REDIRECT:/quadros/1");
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: "ana@exemplo.com",
      password: "certa",
    });
  });

  it("ignora um next que leva para fora do app", async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });

    await expect(
      signIn(null, form({ email: "ana@exemplo.com", password: "certa", next: "https://site-falso.com" })),
    ).rejects.toThrow("NEXT_REDIRECT:/quadros");
  });
});

describe("signOut", () => {
  it("encerra a sessão deste aparelho e leva ao login", async () => {
    auth.signOut.mockResolvedValue({ error: null });

    await expect(signOut()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("leva ao login mesmo se o Supabase falhar ao encerrar", async () => {
    auth.signOut.mockResolvedValue({ error: { code: "unexpected_failure" } });

    await expect(signOut()).rejects.toThrow("NEXT_REDIRECT:/login");
  });
});
