// Mudanças de card que a tela já mostra e o servidor ainda não confirmou. As colunas do
// servidor nunca são alteradas: a tela é sempre "servidor + mudanças a caminho". Se uma
// falhar, basta tirá-la da lista e o card volta sozinho ao lugar.
//
// { type: "move", cardId, columnId, position? }   sem position: fim da coluna
// { type: "complete", cardId, completedAt }
// { type: "archive", cardId }
// settled: o servidor já gravou, só falta chegarem os dados novos.

export function findCard(columns, cardId) {
  const column = columns.find(({ cards }) => cards.some((card) => card.id === cardId));
  const index = column ? column.cards.findIndex((card) => card.id === cardId) : -1;
  return column ? { column, index, card: column.cards[index] } : null;
}

const withoutCard = (cards, cardId) => cards.filter((card) => card.id !== cardId);

const APPLY = {
  move(columns, { cardId, columnId, position = Infinity }) {
    const found = findCard(columns, cardId);
    if (!found || !columns.some((column) => column.id === columnId)) return columns;

    return columns.map((column) => {
      const leaves = column.id === found.column.id;
      const arrives = column.id === columnId;
      if (!leaves && !arrives) return column;

      const cards = withoutCard(column.cards, cardId);
      if (arrives) cards.splice(position, 0, found.card);
      return { ...column, cards, totalCards: column.totalCards - leaves + arrives };
    });
  },

  complete: (columns, { cardId, completedAt }) =>
    columns.map((column) => ({
      ...column,
      cards: column.cards.map((card) => (card.id === cardId ? { ...card, completedAt } : card)),
    })),

  // totalCards não muda: o arquivado continua impedindo a exclusão da coluna (RN06).
  archive: (columns, { cardId }) =>
    columns.map((column) => ({ ...column, cards: withoutCard(column.cards, cardId) })),
};

export function applyChanges(columns, changes) {
  return changes.reduce((current, change) => APPLY[change.type](current, change), columns);
}

export function removeChange(changes, { type, cardId }) {
  return changes.filter((change) => change.type !== type || change.cardId !== cardId);
}

// Só a última mudança de cada tipo vale: mover duas vezes seguidas mostra o último lugar.
export function addChange(changes, change) {
  return [...removeChange(changes, change), change];
}

function isInServerData(columns, change) {
  const found = findCard(columns, change.cardId);
  if (!found) return true;
  if (change.type === "archive") return false;
  if (change.type === "complete") return Boolean(found.card.completedAt) === Boolean(change.completedAt);
  const last = found.column.cards.length - 1;
  return found.column.id === change.columnId && found.index === Math.min(change.position ?? last, last);
}

// Chegaram colunas novas do servidor: o que elas já trazem sai da lista.
export function dropConfirmed(columns, changes) {
  return changes.filter((change) => !change.settled && !isInServerData(columns, change));
}
