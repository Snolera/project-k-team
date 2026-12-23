import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { GITHUB_URL } from "@/lib/site";
import LandingPage, { metadata } from "./page";

// O Vite entrega o endereço do PNG; o Next entrega também o tamanho.
vi.mock("@/components/ui/Brand/logo.png", () => ({
  default: { src: "/logo.png", width: 48, height: 48 },
}));

describe("landing", () => {
  beforeEach(() => {
    render(<LandingPage />);
  });

  it("tem um só h1 e as seções em ordem", () => {
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 2 }).map((title) => title.textContent)).toEqual([
      "Tudo sobre a tarefa fica no card",
      "Um quadro para cada projeto",
      "No celular, deslize entre as colunas",
      "Feito para não atrapalhar",
      "Conheça o código do projeto",
    ]);
  });

  it("só o Abrir leva ao login", () => {
    const toLogin = screen.getAllByRole("link").filter((a) => a.getAttribute("href") === "/login");

    expect(toLogin).toHaveLength(1);
    expect(toLogin[0]).toHaveAccessibleName("Abrir o K-TEAM");
  });

  it("os outros links ficam na página ou vão ao GitHub", () => {
    const hrefs = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    const others = hrefs.filter((href) => !["/login", "/", GITHUB_URL].includes(href));

    expect(others.every((href) => href.startsWith("#"))).toBe(true);
    others.forEach((href) => expect(document.querySelector(href)).toBeInTheDocument());
    expect(hrefs.filter((href) => href === GITHUB_URL)).toHaveLength(2);
  });

  it("o primeiro item do Tab pula para o conteúdo", () => {
    expect(screen.getAllByRole("link")[0]).toHaveAccessibleName("Pular para o conteúdo");
  });

  it("todo print tem descrição e tamanho, e só o da abertura tem prioridade", () => {
    const prints = within(screen.getByRole("main")).getAllByRole("img");

    expect(prints).toHaveLength(8);
    prints.forEach((img) => {
      expect(img).toHaveAccessibleName();
      expect(img).toHaveAttribute("width");
      expect(img).toHaveAttribute("height");
    });
    expect(prints.map((img) => img.getAttribute("loading"))).toEqual([
      "eager",
      ...Array(7).fill("lazy"),
    ]);
  });

  it("não sobrou texto entre colchetes nem menção à demonstração", () => {
    expect(document.body.textContent).not.toMatch(/\[|\]|demonstração/i);
  });
});

it("a landing aparece nos buscadores", () => {
  expect(metadata.robots).toEqual({ index: true, follow: true });
});
