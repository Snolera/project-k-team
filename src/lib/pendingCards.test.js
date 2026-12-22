// @vitest-environment node
import { addChange, applyChanges, dropConfirmed } from "./pendingCards";

const card = (id, completedAt = null) => ({ id, completedAt });
const COLUMNS = [
  { id: "c1", totalCards: 4, cards: [card("a"), card("b"), card("c")] },
  { id: "c2", totalCards: 1, cards: [card("d")] },
];
const ids = (columns) => columns.map(({ cards }) => cards.map(({ id }) => id).join(""));
const move = (cardId, columnId, position) => ({ type: "move", cardId, columnId, position });

it.each([
  ["para o fim de outra coluna", move("a", "c2"), ["bc", "da"]],
  ["para um lugar de outra coluna", move("a", "c2", 0), ["bc", "ad"]],
  ["para cima", move("c", "c1", 1), ["acb", "d"]],
  ["para baixo", move("a", "c1", 1), ["bac", "d"]],
  ["além do fim", move("a", "c1", 99), ["bca", "d"]],
  ["para coluna que sumiu", move("a", "x"), ["abc", "d"]],
  ["card que sumiu", move("x", "c2"), ["abc", "d"]],
])("move %s", (_name, change, expected) => {
  expect(ids(applyChanges(COLUMNS, [change]))).toEqual(expected);
  expect(ids(COLUMNS)).toEqual(["abc", "d"]);
});

it("o total da coluna acompanha o card movido, mas conta o arquivado (RN06)", () => {
  const totals = (change) => applyChanges(COLUMNS, [change]).map((column) => column.totalCards);

  expect(totals(move("a", "c2"))).toEqual([3, 2]);
  expect(totals(move("a", "c1", 2))).toEqual([4, 1]);
  expect(totals({ type: "archive", cardId: "a" })).toEqual([4, 1]);
});

it("conclui sem mudar a coluna e arquiva tirando da coluna", () => {
  const [first] = applyChanges(COLUMNS, [
    { type: "complete", cardId: "b", completedAt: "2026-12-22" },
    { type: "archive", cardId: "a" },
  ]);

  expect(first.cards).toEqual([card("b", "2026-12-22"), card("c")]);
});

it("a mudança nova substitui a anterior do mesmo tipo e card", () => {
  const first = move("a", "c2");
  const other = move("b", "c2");
  const complete = { type: "complete", cardId: "a", completedAt: null };
  const last = move("a", "c1", 0);

  expect(addChange([first, other, complete], last)).toEqual([other, complete, last]);
});

it("com dados novos, solta o que já foi gravado e mantém o que ainda está a caminho", () => {
  const waiting = move("a", "c2");
  const settled = { ...move("b", "c2"), settled: true };
  const alreadyThere = move("c", "c1", 2);
  const gone = { type: "archive", cardId: "z" };

  expect(dropConfirmed(COLUMNS, [waiting, settled, alreadyThere, gone])).toEqual([waiting]);
});
