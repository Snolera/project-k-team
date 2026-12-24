import { requireUser } from "@/lib/supabase/auth";

// Base das actions das partes do card (checklists, imagens e comentários). Só para o servidor.

export const MESSAGES = {
  generic: "Não foi possível salvar agora. Tente de novo.",
  cardNotFound: "Card não encontrado. Ele pode ter sido arquivado ou apagado.",
  checklistNotFound: "Checklist não encontrado. Ele pode ter sido excluído.",
  sourceNotFound: "Um dos checklists escolhidos não existe mais. Escolha o card de novo.",
  itemNotFound: "Item não encontrado. Ele pode ter sido excluído.",
  commentNotFound: "Comentário não encontrado. Ele pode ter sido excluído.",
  imageNotFound: "Imagem não encontrada. Ela pode ter sido excluída.",
};

const ID_MESSAGES = {
  boardId: MESSAGES.cardNotFound,
  cardId: MESSAGES.cardNotFound,
  checklistId: MESSAGES.checklistNotFound,
  itemId: MESSAGES.itemNotFound,
  commentId: MESSAGES.commentNotFound,
  attachmentId: MESSAGES.imageNotFound,
};
// Campos em que a mensagem da validação ajuda quem está na tela.
const EXPLAINED_FIELDS = ["title", "content", "body", "fileName", "mimeType"];

// Código do Postgres para violação de chave estrangeira.
export const FOREIGN_KEY_VIOLATION = "23503";

// Só o código vai para o log: o texto da pessoa e a mensagem do banco ficam de fora.
function failure(logMessage, error) {
  console.error(logMessage, { code: error?.code ?? "request_failed" });
  return { error: MESSAGES.generic, canRetry: true };
}

function invalid(parsed) {
  const { path, message } = parsed.error.issues[0];
  if (EXPLAINED_FIELDS.includes(path[0])) return { error: message };
  return { error: ID_MESSAGES[path[0]] ?? MESSAGES.generic };
}

// Toda action passa por aqui: sessão, validação e falha de conexão.
// work(supabase, data, userId) devolve o resultado, ou { dbError } se o banco recusou.
export async function perform(schema, input, logMessage, work) {
  const { supabase, userId } = await requireUser();

  const parsed = schema.safeParse(input);
  if (!parsed.success) return invalid(parsed);

  try {
    const result = await work(supabase, parsed.data, userId);
    return result.dbError ? failure(logMessage, result.dbError) : result;
  } catch (cause) {
    return failure(logMessage, cause);
  }
}

// Altera uma linha. O RLS não dá erro para o que é de outra pessoa: só não encontra nada.
export async function updateRow(query, notFound) {
  const { data, error } = await query.select("id");
  if (error) return { dbError: error };
  return data.length > 0 ? { ok: true } : { error: notFound };
}

// Por quê: apagar o que já não existe também é sucesso. Se a resposta se perder na
// conexão, "Tentar de novo" termina bem em vez de mostrar "não encontrado".
export async function deleteRow(query) {
  const { error } = await query;
  return error ? { dbError: error } : { ok: true };
}
