"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import { createCardSchema, updateCardSchema } from "@/validators/cards";

const MESSAGES = {
  generic: "Não foi possível salvar agora. Tente de novo.",
  cardNotFound: "Card não encontrado. Ele pode ter sido arquivado ou apagado.",
  columnNotFound: "Coluna não encontrada. Atualize a página.",
};

// Nome do campo na tela → coluna da tabela cards.
const COLUMNS = {
  title: "title",
  description: "description",
  priority: "priority",
  dueDate: "due_date",
};

// Só o código vai para o log: o texto do card e a mensagem do banco ficam de fora.
function failure(logMessage, error) {
  console.error(logMessage, { code: error?.code ?? "request_failed" });
  return { error: MESSAGES.generic, canRetry: true };
}

// Mensagem do campo com problema. Se o problema é o id ou o formato do pedido,
// não há campo na tela para corrigir.
function invalid(parsed, idMessages) {
  const { path, code, message } = parsed.error.issues[0];
  if (idMessages[path[0]]) return { error: idMessages[path[0]] };
  const isFieldError = path.length > 0 && code !== "unrecognized_keys" && code !== "custom";
  return { error: isFieldError ? message : MESSAGES.generic };
}

export async function createCard(input) {
  const { supabase } = await requireUser();

  const parsed = createCardSchema.safeParse(input);
  if (!parsed.success) {
    return invalid(parsed, {
      boardId: MESSAGES.columnNotFound,
      columnId: MESSAGES.columnNotFound,
    });
  }

  const { boardId, columnId, title } = parsed.data;
  const logMessage = "Falha ao criar card";

  let result;
  try {
    // A função do banco calcula a posição com o quadro travado: dois cards criados
    // ao mesmo tempo não ficam com a mesma posição.
    result = await supabase.rpc("create_card", { p_column_id: columnId, p_title: title });
  } catch (cause) {
    return failure(logMessage, cause);
  }

  if (result.error?.message === "column_not_found") return { error: MESSAGES.columnNotFound };
  if (result.error) return failure(logMessage, result.error);

  revalidatePath(`/quadros/${boardId}`);
  return { ok: true, cardId: result.data };
}

// Recebe só os campos que mudaram: { boardId, cardId, title?, description?, priority?, dueDate? }.
// Por quê: gravar o card inteiro apagaria o que outra aba acabou de mudar em outro campo.
export async function updateCard(input) {
  const { supabase } = await requireUser();

  const { boardId: rawBoardId, cardId: rawCardId, ...changes } = input ?? {};
  const parsed = updateCardSchema.safeParse({ boardId: rawBoardId, cardId: rawCardId, changes });
  if (!parsed.success) {
    return invalid(parsed, { boardId: MESSAGES.cardNotFound, cardId: MESSAGES.cardNotFound });
  }

  const { boardId, cardId } = parsed.data;
  const row = Object.fromEntries(
    Object.entries(parsed.data.changes).map(([field, value]) => [COLUMNS[field], value]),
  );
  const logMessage = "Falha ao salvar card";

  let result;
  try {
    result = await supabase
      .from("cards")
      .update(row)
      .eq("id", cardId)
      .eq("board_id", boardId)
      .is("archived_at", null)
      .select("id");
  } catch (cause) {
    return failure(logMessage, cause);
  }

  if (result.error) return failure(logMessage, result.error);
  // O RLS não dá erro para card de outra pessoa: só não encontra nenhuma linha.
  if (result.data.length === 0) return { error: MESSAGES.cardNotFound };

  revalidatePath(`/quadros/${boardId}`);
  return { ok: true };
}
