// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abcd.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_123";

let claims = null;
let refreshCookie = false;

// Simula o Supabase: getClaims pode renovar o token e gravar o cookie novo.
vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn((url, key, { cookies }) => ({
    auth: {
      getClaims: vi.fn(async () => {
        if (refreshCookie) {
          await cookies.setAll([{ name: "sb-token", value: "novo", options: { path: "/" } }], {
            "Cache-Control": "private, no-store",
          });
        }
        return { data: claims ? { claims } : null, error: null };
      }),
    },
  })),
}));

const { routeDecision, updateSession } = await import("./proxy");

const request = (path) => new NextRequest(new URL(path, "https://app.test"));

beforeEach(() => {
  claims = null;
  refreshCookie = false;
});

describe("routeDecision", () => {
  it("sem sessão, qualquer página leva ao login", () => {
    expect(routeDecision("/quadros", false)).toEqual({ redirectTo: "/login", keepNext: true });
  });

  it("sem sessão, o login fica aberto", () => {
    expect(routeDecision("/login", false)).toBeNull();
  });

  it("com sessão, o login leva aos quadros", () => {
    expect(routeDecision("/login", true)).toEqual({ redirectTo: "/quadros" });
  });

  it("com sessão, as páginas do app abrem", () => {
    expect(routeDecision("/quadros/1", true)).toBeNull();
  });

  it("não confunde /login-falso com a tela de login", () => {
    expect(routeDecision("/loginfalso", false)).toEqual({ redirectTo: "/login", keepNext: true });
  });
});

describe("updateSession", () => {
  it("sem sessão, manda ao login guardando a página pedida", async () => {
    const response = await updateSession(request("/quadros/1?card=2"));

    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location"));
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("next")).toBe("/quadros/1?card=2");
  });

  it("com sessão, deixa a página seguir", async () => {
    claims = { sub: "user-1" };

    const response = await updateSession(request("/quadros"));

    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("leva o cookie renovado e o bloqueio de cache também no redirecionamento", async () => {
    claims = { sub: "user-1" };
    refreshCookie = true;

    const response = await updateSession(request("/login"));

    expect(new URL(response.headers.get("location")).pathname).toBe("/quadros");
    expect(response.cookies.get("sb-token")?.value).toBe("novo");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });
});
