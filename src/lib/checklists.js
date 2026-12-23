// Limites iguais às restrições das tabelas checklists e checklist_items (migration 1).
// Fica fora de validators/ para a tela não levar o Zod para o navegador.
export const CHECKLIST_TITLE_MAX = 120;
export const CHECKLIST_ITEM_MAX = 300;
// Itens por envio em "Item em massa". Limite do app, não do banco.
export const BULK_ITEMS_MAX = 100;
// "Copiar de outro card": checklists por cópia e cards mostrados para escolher.
export const COPY_CHECKLISTS_MAX = 50;
export const CHECKLIST_SOURCES_LIMIT = 300;

// Ordem de checklists e itens. O id desempata posições iguais: a ordem não muda de uma
// carga para outra.
export const byPosition = (a, b) => a.position - b.position || (a.id < b.id ? -1 : 1);

// Põe na lista, no lugar certo. Se o id já está nela, troca.
export function putInOrder(list, entry) {
  return [...list.filter(({ id }) => id !== entry.id), entry].toSorted(byPosition);
}

export function patchById(list, id, change) {
  return list.map((entry) => (entry.id === id ? { ...entry, ...change } : entry));
}

export function countDone(items) {
  return items.filter((item) => item.done).length;
}
