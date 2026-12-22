"use server";

import {
  deleteRow,
  FOREIGN_KEY_VIOLATION,
  MESSAGES,
  perform,
  updateRow,
} from "@/lib/serverActions";
import {
  commentIdsSchema,
  createCommentSchema,
  updateCommentSchema,
} from "@/validators/comments";

// O quadro não mostra comentários: nenhuma destas actions precisa atualizá-lo.

// O id vem da tela: repetir o pedido depois de perder a resposta encontra o comentário
// já criado, em vez de criar outro igual.
export async function createComment(input) {
  return perform(
    createCommentSchema,
    input,
    "Falha ao criar comentário",
    async (supabase, { boardId, cardId, commentId, body }) => {
      const card = await supabase
        .from("cards")
        .select("id, comments(id, created_at)")
        .eq("id", cardId)
        .eq("board_id", boardId)
        .is("archived_at", null)
        // Filtra só a lista de dentro: o card vem mesmo sem esse comentário.
        .eq("comments.id", commentId)
        .maybeSingle();
      if (card.error) return { dbError: card.error };
      if (!card.data) return { error: MESSAGES.cardNotFound };

      const [existing] = card.data.comments;
      if (existing) return { ok: true, createdAt: existing.created_at };

      const { data, error } = await supabase
        .from("comments")
        .insert({ id: commentId, card_id: cardId, body })
        .select("created_at")
        .maybeSingle();
      if (error?.code === FOREIGN_KEY_VIOLATION) return { error: MESSAGES.cardNotFound };
      return error ? { dbError: error } : { ok: true, createdAt: data.created_at };
    },
  );
}

// O banco atualiza updated_at sozinho: é o que vira a marca "editado".
export async function updateComment(input) {
  return perform(
    updateCommentSchema,
    input,
    "Falha ao salvar comentário",
    (supabase, { cardId, commentId, body }) =>
      updateRow(
        supabase.from("comments").update({ body }).eq("id", commentId).eq("card_id", cardId),
        MESSAGES.commentNotFound,
      ),
  );
}

export async function deleteComment(input) {
  return perform(
    commentIdsSchema,
    input,
    "Falha ao excluir comentário",
    (supabase, { cardId, commentId }) =>
      deleteRow(supabase.from("comments").delete().eq("id", commentId).eq("card_id", cardId)),
  );
}
