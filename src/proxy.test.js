import { unstable_doesMiddlewareMatch as doesProxyMatch } from "next/experimental/testing/server";
import { describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config.mjs";
import { config } from "./proxy";

vi.mock("@/lib/supabase/proxy", () => ({ updateSession: vi.fn() }));

const checksSession = (url) => doesProxyMatch({ config, nextConfig: {}, url });

describe("páginas que passam pela checagem de sessão", () => {
  it.each(["/", "/robots.txt", "/sitemap.xml", "/landing/quadro-360.webp"])(
    "%s abre sem consultar a sessão",
    (url) => expect(checksSession(url)).toBe(false),
  );

  it.each([
    "/login",
    "/quadros",
    "/quadros/1",
    "/quadros/1/cards/2",
    "/arquivo",
    "/robots.txt/quadros",
    "/sitemap.xml/quadros",
  ])("%s continua protegida", (url) => expect(checksSession(url)).toBe(true));
});

describe("buscadores (RNF08)", () => {
  it("o noindex vale para tudo, menos a landing", async () => {
    const [rule] = await nextConfig.headers();

    expect(rule.source).toBe("/:path+");
    expect(rule.headers).toEqual([{ key: "X-Robots-Tag", value: "noindex, nofollow" }]);
  });
});
