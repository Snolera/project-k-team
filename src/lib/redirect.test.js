// @vitest-environment node
import { describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";

describe("safeNextPath", () => {
  it("aceita caminho interno, com busca", () => {
    expect(safeNextPath("/quadros/123?card=9")).toBe("/quadros/123?card=9");
  });

  it.each([
    ["https://site-falso.com", "endereço de outro site"],
    ["//site-falso.com", "endereço sem protocolo"],
    ["/\\site-falso.com", "barra invertida que o navegador trata como //"],
    ["quadros", "caminho sem barra inicial"],
    ["/login", "a própria tela de login (evita voltar para ela)"],
    ["", "vazio"],
    [null, "ausente"],
  ])("troca %s pela página inicial (%s)", (value) => {
    expect(safeNextPath(value)).toBe("/quadros");
  });
});
