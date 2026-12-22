// @vitest-environment node
import { isSamePlace, positionAt, stepTarget } from "./dropTarget";

const COLUMNS = [
  { id: "c1", cards: [{ id: "a" }, { id: "b" }, { id: "c" }] },
  { id: "c2", cards: [] },
  { id: "c3", cards: [{ id: "d" }] },
];
const at = (columnId, position) => ({ columnId, position });

it.each([
  [0, 0],
  [101, 1],
  [250, 2],
  [999, 3],
])("com o centro em %i, entra na posição %i", (center, expected) => {
  expect(positionAt([100, 200, 300], center)).toBe(expected);
});

it.each([
  ["ArrowDown", at("c1", 0), at("c1", 1)],
  ["ArrowDown", at("c1", 2), at("c1", 2)],
  ["ArrowUp", at("c1", 1), at("c1", 0)],
  ["ArrowUp", at("c1", 0), at("c1", 0)],
  ["ArrowRight", at("c1", 2), at("c2", 0)],
  ["ArrowRight", at("c2", 0), at("c3", 0)],
  ["ArrowRight", at("c3", 1), at("c3", 1)],
  ["ArrowLeft", at("c1", 0), at("c1", 0)],
])("%s a partir de %o", (key, from, expected) => {
  expect(stepTarget(COLUMNS, "a", from, key)).toEqual(expected);
});

it("sabe quando o destino é o próprio lugar", () => {
  expect(isSamePlace(COLUMNS, "b", at("c1", 1))).toBe(true);
  expect(isSamePlace(COLUMNS, "b", at("c1", 0))).toBe(false);
  expect(isSamePlace(COLUMNS, "b", at("c3", 1))).toBe(false);
});
