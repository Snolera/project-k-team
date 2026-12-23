import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INTERVAL } from "@/hooks/useAutoCarousel";
import StepsCarousel from "./StepsCarousel";

const TITLES = ["Escreva", "Divida", "Guarde"];
const SLIDE = 300;
let isPhone;
let reducedMotion;
let setVisible;

const track = () => screen.getByRole("list");
const dot = (number) => screen.getByRole("button", { name: new RegExp(`^Passo ${number} de 3`) });
const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

// O jsdom não calcula layout: cada passo fica a 300px do anterior, e rolar é imediato.
function setup() {
  render(
    <StepsCarousel titles={TITLES}>
      {TITLES.map((title) => (
        <li key={title}>{title}</li>
      ))}
      <li aria-hidden="true">{TITLES[0]}</li>
    </StepsCarousel>,
  );
  [...track().children].forEach((slide, index) =>
    Object.defineProperty(slide, "offsetLeft", { value: 16 + index * SLIDE }),
  );
  track().scrollTo = ({ left }) => {
    track().scrollLeft = left;
    fireEvent.scroll(track());
  };
  act(() => setVisible(true));
}

beforeEach(() => {
  isPhone = true;
  reducedMotion = false;
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", (query) => ({
    matches: query.includes("reduced-motion") ? reducedMotion : isPhone,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback) {
        setVisible = (isIntersecting) => callback([{ isIntersecting }]);
      }
      observe() {}
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("carrossel dos passos", () => {
  it("troca sozinho no intervalo, muda a bolinha e segue para a direita sem fim", () => {
    setup();
    expect(dot(1)).toHaveAttribute("aria-current", "true");

    wait(INTERVAL - 100);
    expect(dot(1)).toHaveAttribute("aria-current", "true");
    wait(100);
    expect(dot(2)).toHaveAttribute("aria-current", "true");
    expect(dot(1)).not.toHaveAttribute("aria-current");
    wait(INTERVAL);
    // Do 3 vai para a cópia do 1, à direita, e só depois de parar volta ao original.
    wait(INTERVAL);
    expect(track().scrollLeft).toBe(3 * SLIDE);
    expect(dot(1)).toHaveAttribute("aria-current", "true");
    wait(200);
    expect(track().scrollLeft).toBe(0);
    expect(dot(1)).toHaveAttribute("aria-current", "true");
    wait(INTERVAL);
    expect(track().scrollLeft).toBe(SLIDE);
  });

  it("não troca em telas maiores que o celular", () => {
    isPhone = false;
    setup();
    wait(20000);
    expect(track().scrollLeft).toBe(0);
  });

  it("não troca fora da tela", () => {
    setup();
    act(() => setVisible(false));
    wait(20000);
    expect(track().scrollLeft).toBe(0);
  });

  it("pausa e retoma pelo botão", () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Pausar a troca de passos" }));
    wait(20000);
    expect(track().scrollLeft).toBe(0);

    fireEvent.click(screen.getByRole("button", { name: "Retomar a troca de passos" }));
    wait(INTERVAL);
    expect(track().scrollLeft).toBe(SLIDE);
  });

  it("a bolinha leva ao passo e encerra a troca automática", () => {
    setup();
    fireEvent.click(dot(3));
    expect(dot(3)).toHaveAttribute("aria-current", "true");
    wait(20000);
    expect(dot(3)).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "Retomar a troca de passos" })).toBeInTheDocument();
  });

  it("deslizar com o dedo encerra a troca automática; só encostar, não", () => {
    setup();
    fireEvent.touchStart(track());
    fireEvent.touchEnd(track());
    wait(INTERVAL);
    expect(track().scrollLeft).toBe(SLIDE);

    fireEvent.touchStart(track());
    track().scrollLeft = 2 * SLIDE;
    fireEvent.scroll(track());
    fireEvent.touchEnd(track());
    expect(dot(3)).toHaveAttribute("aria-current", "true");
    wait(20000);
    expect(track().scrollLeft).toBe(2 * SLIDE);
  });

  it("com o dedo na tela, a volta ao original espera soltar", () => {
    setup();
    fireEvent.touchStart(track());
    track().scrollLeft = 3 * SLIDE;
    fireEvent.scroll(track());
    wait(1000);
    expect(track().scrollLeft).toBe(3 * SLIDE);
    fireEvent.touchEnd(track());
    wait(200);
    expect(track().scrollLeft).toBe(0);
  });

  it("espera enquanto o foco está nas bolinhas", () => {
    setup();
    fireEvent.focus(dot(1));
    wait(20000);
    expect(track().scrollLeft).toBe(0);
    fireEvent.blur(dot(1));
    wait(INTERVAL);
    expect(track().scrollLeft).toBe(SLIDE);
  });
});
