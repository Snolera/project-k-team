"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import {
  checklistIdsSchema,
  createChecklistSchema,
  itemContentSchema,
  itemDoneSchema,
  itemIdsSchema,
  renameChecklistSchema,
  restoreItemSchema,
} from "@/validators/checklists";

const MESSAGES = {
  generic: "Não foi possível salvar agora. Tente de novo.",
  cardNotFound: "Card não encontrado. Ele pode ter sido arquivado ou apagado.",
  checklistNotFound: "Checklist não encontrado. Ele pode ter sido excluído.",
  itemNotFound: "Item não encontrado. Ele pode ter sido excluído.",
};

const ID_MESSAGES = {
  boardId: MESSAGES.cardNotFound,
  cardId: MESSAGES.cardNotFound,
  checklistId: MESSAGES.checklistNotFound,
  itemId: MESSAGES.itemNotFound,
};
const TEXT_FIELDS = ["title", "content"];

// Código do Postgres para violação de chave estrangeira.
const FOREIGN_KEY_VIOLATION = "23503";

// Só o código vai para o log: o texto da pessoa e a mensagem do banco ficam de fora.
function failure(logMessage, error) {
  console.error(logMessage, { code: error?.code ?? "request_failed" });
  return { error: MESSAGES.generic, canRetry: true };
}

function invalid(parsed) {
  const { path, message } = parsed.error.issues[0];
  if (TEXT_FIELDS.includes(path[0])) return { error: message };
  return { error: ID_MESSAGES[path[0]] ?? MESSAGES.generic };
}

// Todas as actions passam por aqui: sessão, validação e falha de conexão.
// work(supabase, data) devolve o resultado, ou { dbError } se o banco recusou.
async function perform(schema, input, logMessage, work) {
  const { supabase } = await requireUser();

  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid(parsed);

  try {
    const result = await work(supabase, parsed.data);
    return result.dbError ? failure(logMessage, result.dbError) : result;
  } catch (cause) {
    return failure(logMessage, cause);
  }
}

// O quadro mostra o progresso (2/5): muda quando muda a quantidade ou a marcação.
const refreshBoard = (boardId) => revalidatePath(`/quadros/${boardId}`);

const nextPosition = (rows) => Math.max(-1, ...rows.map((row) => row.position)) + 1;

// Altera uma linha. O RLS não dá erro para o que é de outra pessoa: só não encontra nada.
async function updateRow(query, notFound) {
  const { data, error } = await query.select("id");
  if (error) return { dbError: error };
  return data.length > 0 ? { ok: true } : { error: notFound };
}

// Por quê: apagar o que já não existe também é sucesso. Se a resposta se perder na
// conexão, "Tentar de novo" termina bem em vez de mostrar "não encontrado".
async function deleteRow(query, boardId) {
  const { error } = await query;
  if (error) return { dbError: error };
  refreshBoard(boardId);
  return { ok: true };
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
      deleteRow(supabase.from("checklists").delete().eq("id", checklistId), boardId),
  );
}

// Sem position, o item vai para o fim.
async function insertItem(supabase, { boardId, checklistId, itemId, content, position, done }) {
  const checklist = await supabase
    .from("checklists")
    // cards!inner: o checklist só é encontrado se o card dele passar nos filtros.
    .select("id, checklist_items(id, position), cards!inner(id)")
    .eq("id", checklistId)
    .eq("cards.board_id", boardId)
    .is("cards.archived_at", null)
    .maybeSingle();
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
      deleteRow(
        supabase
          .from("checklist_items")
          .delete()
          .eq("id", itemId)
          .eq("checklist_id", checklistId),
        boardId,
      ),
  );
}
