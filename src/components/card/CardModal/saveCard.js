import { createCard, updateCard } from "@/actions/cards";
import { callAction } from "@/lib/actions";

// Devolve a função `save` do useAutosave. Sem cardId, a primeira gravação cria o card
// (só o título; o resto vai em seguida) e as próximas atualizam o card criado.
export function createCardSaver({ boardId, columnId, cardId, onCreated }) {
  let id = cardId;

  return async function save(changes) {
    if (id) return callAction(updateCard, { boardId, cardId: id, ...changes });

    const { title } = changes;
    const result = await callAction(createCard, { boardId, columnId, title });
    if (!result.ok) return result;

    id = result.cardId;
    onCreated(id);
    return { ok: true, saved: { title } };
  };
}
