"use server";

import { revalidatePath } from "next/cache";
import {
  deleteRow,
  FOREIGN_KEY_VIOLATION,
  MESSAGES,
  perform,
  updateRow,
} from "@/lib/serverActions";
import {
  checklistIdsSchema,
  createChecklistSchema,
  createItemsSchema,
  itemContentSchema,
  itemDoneSchema,
  itemIdsSchema,
  renameChecklistSchema,
  restoreItemSchema,
} from "@/validators/checklists";

// O quadro mostra o progresso (2/5): muda quando muda a quantidade ou a marcação.
const refreshBoard = (boardId) => revalidatePath(`/quadros/${boardId}`);

const nextPosition = (rows) => Math.max(-1, ...rows.map((row) => row.position)) + 1;

async function deleteAndRefresh(query, boardId) {
  const result = await deleteRow(query);
  if (result.ok) refreshBoard(boardId);
  return result;
}

// O id vem da tela. Assim, repetir o pedido depois de perder a resposta encontra a linha
// já criada, em vez de criar outra igual.
export async function createChecklist(input) {
  return perform(
    createChecklistSchema,
    input,
    "Falha ao criar checklist",
    async (supabase, { boardId, cardId, checklistId, title }) => {
      const card = await supabase
        .from("cards")
        .select("id, checklists(id, position)")
        .eq("id", cardId)
        .eq("board_id", boardId)
        .is("archived_at", null)
        .maybeSingle();
      if (card.error) return { dbError: card.error };
      if (!card.data) return { error: MESSAGES.cardNotFound };

      const existing = card.data.checklists.find((checklist) => checklist.id === checklistId);
      if (existing) return { ok: true, position: existing.position };

      const position = nextPosition(card.data.checklists);
      const { error } = await supabase
        .from("checklists")
        .insert({ id: checklistId, card_id: cardId, title, position });
      if (error?.code === FOREIGN_KEY_VIOLATION) return { error: MESSAGES.cardNotFound };
      return error ? { dbError: error } : { ok: true, position };
    },
  );
}

export async function renameChecklist(input) {
  return perform(
    renameChecklistSchema,
    input,
    "Falha ao renomear checklist",
    (supabase, { checklistId, title }) =>
      updateRow(
        supabase.from("checklists").update({ title }).eq("id", checklistId),
        MESSAGES.checklistNotFound,
      ),
  );
}

// O banco apaga junto os itens.
export async function deleteChecklist(input) {
  return perform(
    checklistIdsSchema,
    input,
    "Falha ao excluir checklist",
    (supabase, { boardId, checklistId }) =>
      deleteAndRefresh(supabase.from("checklists").delete().eq("id", checklistId), boardId),
  );
}

function readChecklist(supabase, { boardId, checklistId }) {
  return supabase
    .from("checklists")
    // cards!inner: o checklist só é encontrado se o card dele passar nos filtros.
    .select("id, checklist_items(id, position), cards!inner(id)")
    .eq("id", checklistId)
    .eq("cards.board_id", boardId)
    .is("cards.archived_at", null)
    .maybeSingle();
}

// Sem position, o item vai para o fim.
async function insertItem(supabase, { boardId, checklistId, itemId, content, position, done }) {
  const checklist = await readChecklist(supabase, { boardId, checklistId });
  if (checklist.error) return { dbError: checklist.error };
  if (!checklist.data) return { error: MESSAGES.checklistNotFound };

  const items = checklist.data.checklist_items;
  const existing = items.find((item) => item.id === itemId);
  if (existing) return { ok: true, position: existing.position };

  const place = position ?? nextPosition(items);
  const { error } = await supabase.from("checklist_items").insert({
    id: itemId,
    checklist_id: checklistId,
    content,
    position: place,
    done_at: done ? new Date().toISOString() : null,
  });
  if (error?.code === FOREIGN_KEY_VIOLATION) return { error: MESSAGES.checklistNotFound };
  if (error) return { dbError: error };

  refreshBoard(boardId);
  return { ok: true, position: place };
}

export async function createItem(input) {
  return perform(itemContentSchema, input, "Falha ao criar item", insertItem);
}

// "Item em massa": entram no fim, na ordem recebida. position é a do primeiro, e os outros
// vêm em seguida. Um insert só: o banco grava todos ou nenhum.
export async function createItems(input) {
  return perform(
    createItemsSchema,
    input,
    "Falha ao criar itens em massa",
    async (supabase, { boardId, checklistId, items }) => {
      const checklist = await readChecklist(supabase, { boardId, checklistId });
      if (checklist.error) return { dbError: checklist.error };
      if (!checklist.data) return { error: MESSAGES.checklistNotFound };

      // Pedido repetido: como entram todos juntos, achar um basta para saber que gravou.
      const saved = checklist.data.checklist_items;
      const indexOf = ({ id }) => items.findIndex((item) => item.itemId === id);
      const existing = saved.find((row) => indexOf(row) >= 0);
      if (existing) return { ok: true, position: existing.position - indexOf(existing) };

      const position = nextPosition(saved);
      const now = new Date().toISOString();
      const { error } = await supabase.from("checklist_items").insert(
        items.map(({ itemId, content, done }, index) => ({
          id: itemId,
          checklist_id: checklistId,
          content,
          position: position + index,
          done_at: done ? now : null,
        })),
      );
      if (error?.code === FOREIGN_KEY_VIOLATION) return { error: MESSAGES.checklistNotFound };
      if (error) return { dbError: error };

      refreshBoard(boardId);
      return { ok: true, position };
    },
  );
}

// "Desfazer" da exclusão: o item volta com o mesmo id, lugar e marcação.
export async function restoreItem(input) {
  return perform(restoreItemSchema, input, "Falha ao restaurar item", insertItem);
}

export async function updateItem(input) {
  return perform(
    itemContentSchema,
    input,
    "Falha ao salvar item",
    (supabase, { checklistId, itemId, content }) =>
      updateRow(
        supabase
          .from("checklist_items")
          .update({ content })
          .eq("id", itemId)
          .eq("checklist_id", checklistId),
        MESSAGES.itemNotFound,
      ),
  );
}

// Recebe o valor final (done), e não "inverter": repetir o pedido dá o mesmo resultado.
export async function setItemDone(input) {
  return perform(
    itemDoneSchema,
    input,
    "Falha ao marcar item",
    async (supabase, { boardId, checklistId, itemId, done }) => {
      const result = await updateRow(
        supabase
          .from("checklist_items")
          .update({ done_at: done ? new Date().toISOString() : null })
          .eq("id", itemId)
          .eq("checklist_id", checklistId),
        MESSAGES.itemNotFound,
      );
      if (result.ok) refreshBoard(boardId);
      return result;
    },
  );
}

export async function deleteItem(input) {
  return perform(
    itemIdsSchema,
    input,
    "Falha ao excluir item",
    (supabase, { boardId, checklistId, itemId }) =>
      deleteAndRefresh(
        supabase
          .from("checklist_items")
          .delete()
          .eq("id", itemId)
          .eq("checklist_id", checklistId),
        boardId,
      ),
  );
}
