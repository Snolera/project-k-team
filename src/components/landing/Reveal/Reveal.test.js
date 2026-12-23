import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Reveal from "./Reveal";

let notify;
let disconnect;
let isWide;

const section = () => screen.getByTestId("section");
const see = (ratio, { visible = ratio * 1000, screenHeight = 800 } = {}) =>
  act(() =>
    notify([
      {
        isIntersecting: ratio > 0,
        intersectionRatio: ratio,
        intersectionRect: { height: visible },
        rootBounds: { height: screenHeight },
      },
    ]),
  );

beforeEach(() => {
  disconnect = vi.fn();
  isWide = false;
  vi.stubGlobal("matchMedia", (query) => ({ matches: query === "(min-width: 768px)" && isWide }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback) {
        notify = callback;
        this.disconnect = disconnect;
      }
      observe() {}
    },
  );
  render(
    <Reveal id="teste" className="extra" data-testid="section">
      <a href="#x">Conteúdo</a>
    </Reveal>,
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("conteúdo que aparece ao rolar", () => {
  it("começa visível: sem JavaScript, nada fica escondido", () => {
    expect(section()).toHaveClass("extra", { exact: true });
    expect(section()).toHaveAttribute("id", "teste");
  });

  it("fora da tela, esconde e, no celular, só aparece com 20% visível", () => {
    see(0);
    expect(section()).toHaveClass("hidden");
    see(0.15);
    expect(section()).toHaveClass("hidden");
    see(0.2);
    expect(section()).not.toHaveClass("hidden");
    expect(section()).toHaveClass("shown");
    expect(disconnect).toHaveBeenCalled();
  });

  it("em telas maiores que o celular, espera 30%", () => {
    isWide = true;
    see(0);
    see(0.25);
    expect(section()).toHaveClass("hidden");
    see(0.3);
    expect(section()).toHaveClass("shown");
  });

  it("não pisca o que já estava na tela ao abrir", () => {
    see(0.1);
    expect(section()).not.toHaveClass("hidden");
    expect(disconnect).toHaveBeenCalled();
  });

  it("seção muito mais alta que a tela aparece ao ocupar metade dela", () => {
    see(0);
    see(0.1, { visible: 200, screenHeight: 360 });
    expect(section()).toHaveClass("shown");
  });

  it.each([
    ["phone", "hiddenPhone"],
    ["wide", "hiddenWide"],
  ])("on=%s esconde só nesse tamanho de tela, e aceita outra tag", (on, className) => {
    render(
      <Reveal as="li" on={on} data-testid="item">
        Passo
      </Reveal>,
    );
    see(0);
    expect(screen.getByTestId("item").tagName).toBe("LI");
    expect(screen.getByTestId("item")).toHaveClass(className, { exact: true });
    see(0.2);
    expect(screen.getByTestId("item")).toHaveClass("shown", { exact: true });
  });

  it("aparece se o foco do teclado chegar antes", () => {
    see(0);
    fireEvent.focus(screen.getByRole("link"));
    expect(section()).toHaveClass("shown");
  });
});
