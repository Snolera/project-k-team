import { findCard } from "./pendingCards";

// Destino de um card arrastado: { columnId, position }. A posição não conta o próprio
// card, como na função move_card do banco.

const othersIn = (column, cardId) => column.cards.filter(({ id }) => id !== cardId).length;

// middles: meio de cada card da coluna, de cima para baixo. O card entra depois de todos
// os que têm o meio acima do centro dele.
export function positionAt(middles, center) {
  return middles.filter((middle) => middle < center).length;
}

export function isSamePlace(columns, cardId, { columnId, position }) {
  const from = findCard(columns, cardId);
  return from?.column.id === columnId && from.index === position;
}

// Próximo destino ao apertar uma seta. Nas pontas, fica onde está.
export function stepTarget(columns, cardId, target, key) {
  const index = columns.findIndex(({ id }) => id === target.columnId);
  const step = { ArrowLeft: -1, ArrowRight: 1 }[key] ?? 0;
  const column = columns[index + step];
  if (!column) return target;

  const wanted = target.position + ({ ArrowUp: -1, ArrowDown: 1 }[key] ?? 0);
  const position = Math.max(0, Math.min(wanted, othersIn(column, cardId)));
  return { columnId: column.id, position };
}
