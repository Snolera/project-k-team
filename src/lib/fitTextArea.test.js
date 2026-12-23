import { afterEach, expect, it, vi } from "vitest";
import { fitTextArea } from "./fitTextArea";

afterEach(() => vi.unstubAllGlobals());

const field = () => {
  const element = document.createElement("textarea");
  Object.defineProperties(element, {
    scrollHeight: { value: 180 },
    offsetHeight: { value: 122 },
    clientHeight: { value: 120 },
  });
  return element;
};

it("sem field-sizing, usa a altura do texto mais as bordas", () => {
  vi.stubGlobal("CSS", { supports: () => false });
  const element = field();
  fitTextArea(element);
  expect(element.style.getPropertyValue("--fit-height")).toBe("182px");
});

it("com field-sizing, deixa por conta do navegador", () => {
  vi.stubGlobal("CSS", { supports: () => true });
  const element = field();
  fitTextArea(element);
  expect(element.style.getPropertyValue("--fit-height")).toBe("");
});
