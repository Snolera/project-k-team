import { describe, expect, it } from "vitest";
import { bulkItemsError, parseBulkItems } from "./bulkItems";

const contents = (text) => parseBulkItems(text).map(({ content }) => content);

describe("parseBulkItems", () => {
  it.each([
    ["Texto", "Texto"],
    ["  - Texto  ", "Texto"],
    ["-Texto", "Texto"],
    [". Texto", "Texto"],
    ["... Texto", "Texto"],
    ["...Texto", "Texto"],
    ["# Texto", "Texto"],
    ["### Texto", "Texto"],
    ["#Texto", "Texto"],
    ["[] Texto", "Texto"],
    ["[ ]Texto", "Texto"],
    ["- [ ] Texto", "Texto"],
    ["-[] Texto", "Texto"],
    ["* Texto", "Texto"],
    ["•\tTexto", "Texto"],
    ["1. Texto", "Texto"],
    ["- [ ] 2) Texto", "Texto"],
    // O que parece marcador, mas é texto.
    ["1.5 litro de água", "1.5 litro de água"],
    ["-5 graus", "-5 graus"],
    [".env configurado", ".env configurado"],
    ["**Negrito** no começo", "**Negrito** no começo"],
    ["[site](https://exemplo.com)", "[site](https://exemplo.com)"],
    ["[?] Texto", "[?] Texto"],
    ['"Não faz na v1" está preenchido', '"Não faz na v1" está preenchido'],
    ["Tem **(?)** - e # no meio...", "Tem **(?)** - e # no meio..."],
  ])("%j vira %j", (line, content) => {
    expect(parseBulkItems(line)).toEqual([{ line: 1, content, done: false }]);
  });

  it.each(["[x] Texto", "- [X] Texto", "* [ x ] Texto"])("%j entra marcado", (line) => {
    expect(parseBulkItems(line)).toEqual([{ line: 1, content: "Texto", done: true }]);
  });

  it("ignora linhas vazias ou só com símbolos e guarda o número da linha", () => {
    const text = "A\r\n\r\n---\r\n- [ ]\r\n1.\r\n  \nB";
    expect(contents(text)).toEqual(["A", "B"]);
    expect(parseBulkItems(text)[1].line).toBe(7);
  });
});

describe("bulkItemsError", () => {
  const check = (text) => bulkItemsError(parseBulkItems(text));

  it("aceita até 100 itens de até 300 caracteres", () => {
    expect(check(Array(100).fill(`- ${"a".repeat(300)}`).join("\n"))).toBeNull();
  });

  it("explica o problema", () => {
    expect(check(" \n---")).toBe("Digite pelo menos um item");
    expect(check(Array(101).fill("a").join("\n"))).toBe(
      "São 101 itens. Adicione até 100 por vez.",
    );
    expect(check(`ok\n\n${"a".repeat(301)}`)).toBe(
      `A linha 3 ("${"a".repeat(30)}…") tem 301 caracteres. Use até 300.`,
    );
  });
});
