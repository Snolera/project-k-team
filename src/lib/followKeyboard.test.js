import { afterEach, expect, it, vi } from "vitest";
import { followKeyboard } from "./followKeyboard";

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

function setup() {
  const viewport = Object.assign(new EventTarget(), { height: 800, offsetTop: 0, scale: 1 });
  vi.stubGlobal("visualViewport", viewport);
  vi.stubGlobal("matchMedia", () => ({ matches: true }));
  document.body.innerHTML = "<div><input></div>";
  const node = document.body.firstChild;
  Object.defineProperty(node, "clientHeight", { value: 800 });
  const field = node.firstChild;
  field.scrollIntoView = vi.fn();
  field.focus();
  const covered = () => node.style.getPropertyValue("--covered-bottom");
  const resize = (values) => {
    Object.assign(viewport, values);
    viewport.dispatchEvent(new Event("resize"));
  };
  return { node, field, covered, resize };
}

it("sobe o painel com o teclado aberto, mostra o campo em uso e volta ao fechar", () => {
  const { node, field, covered, resize } = setup();
  const stop = followKeyboard(node);
  expect(covered()).toBe("0px");

  resize({ height: 480 });
  expect(covered()).toBe("320px");
  expect(field.scrollIntoView).toHaveBeenCalledTimes(1);

  resize({ height: 800 });
  expect(covered()).toBe("0px");
  expect(field.scrollIntoView).toHaveBeenCalledTimes(1);

  stop();
  resize({ height: 480 });
  expect(covered()).toBe("0px");
});

it("zoom de pinça não conta como teclado", () => {
  const { node, field, covered, resize } = setup();
  followKeyboard(node);

  resize({ height: 400, scale: 2 });

  expect(covered()).toBe("0px");
  expect(field.scrollIntoView).not.toHaveBeenCalled();
});
