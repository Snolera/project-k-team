"use server";

import { revalidatePath } from "next/cache";
import { removeCardFiles } from "@/lib/cardFiles";
import { requireUser } from "@/lib/supabase/auth";
import {
  cardIdsSchema,
  completeCardSchema,
  createCardSchema,
  moveCardSchema,
  updateCardSchema,
} from "@/validators/cards";

const MESSAGES = {
  generic: "Não foi possível salvar agora. Tente de novo.",
  cardNotFound: "Card não encontrado. Ele pode ter sido arquivado ou apagado.",
  notArchived: "Este card não está mais no arquivo. Atualize a página.",
  columnNotFound: "Coluna não encontrada. Atualize a página.",
  boardUnavailable:
    "O quadro deste card está arquivado ou foi apagado. Restaure o quadro primeiro.",
};

const CARD_ID_MESSAGES = { boardId: MESSAGES.cardNotFound, cardId: MESSAGES.cardNotFound };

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

// O card entrou ou saiu do arquivo: mudam o quadro, a contagem da lista e o Arquivo.
function revalidateArchive(boardId) {
  revalidatePath(`/quadros/${boardId}`);
  revalidatePath("/quadros");
  revalidatePath("/arquivo");
}

// Mover, concluir e arquivar não têm campo de texto: se o problema não é um id, a
// mensagem do Zod não ajudaria ninguém.
function invalidRequest(parsed, idMessages) {
  return { error: idMessages[parsed.error.issues[0].path[0]] ?? MESSAGES.generic };
}

// Grava num card ativo deste quadro. Devolve o erro para a tela, ou null se gravou.
async function updateActiveCard(supabase, { boardId, cardId }, row, logMessage) {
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
  return null;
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
    return invalid(parsed, CARD_ID_MESSAGES);
  }

  const row = Object.fromEntries(
    Object.entries(parsed.data.changes).map(([field, value]) => [COLUMNS[field], value]),
  );

  const failed = await updateActiveCard(supabase, parsed.data, row, "Falha ao salvar card");
  return failed ?? { ok: true };
}

// Recebe { boardId, cardId, columnId, position? }. Sem position, vai para o fim da coluna.
export async function moveCard(input) {
  const { supabase } = await requireUser();

  const parsed = moveCardSchema.safeParse(input);
  if (!parsed.success) {
    return invalidRequest(parsed, { ...CARD_ID_MESSAGES, columnId: MESSAGES.columnNotFound });
  }

  const { boardId, cardId, columnId, position } = parsed.data;
  const logMessage = "Falha ao mover card";

  let result;
  try {
    // Por quê: mover muda a posição de vários cards. A função do banco faz tudo numa
    // transação, com o quadro travado: ou a ordem inteira muda, ou nada muda.
    result = await supabase.rpc("move_card", {
      p_card_id: cardId,
      p_column_id: columnId,
      p_position: position,
    });
  } catch (cause) {
    return failure(logMessage, cause);
  }

  if (result.error?.message === "card_not_found") return { error: MESSAGES.cardNotFound };
  if (result.error?.message === "column_not_found") return { error: MESSAGES.columnNotFound };
  if (result.error) return failure(logMessage, result.error);

  revalidatePath(`/quadros/${boardId}`);
  return { ok: true };
}

// RN05: concluir não muda a coluna. A data é a do servidor, porque o relógio do
// aparelho pode estar errado.
export async function setCardCompleted(input) {
  const { supabase } = await requireUser();

  const parsed = completeCardSchema.safeParse(input);
  if (!parsed.success) return invalidRequest(parsed, CARD_ID_MESSAGES);

  const completedAt = parsed.data.completed ? new Date().toISOString() : null;
  const failed = await updateActiveCard(
    supabase,
    parsed.data,
    { completed_at: completedAt },
    "Falha ao concluir card",
  );
  return failed ?? { ok: true, completedAt };
}

// A posição fica guardada: ao restaurar, o card volta para perto do lugar antigo.
export async function archiveCard(input) {
  const { supabase } = await requireUser();

  const parsed = cardIdsSchema.safeParse(input);
  if (!parsed.success) return invalidRequest(parsed, CARD_ID_MESSAGES);

  const row = { archived_at: new Date().toISOString() };
  const failed = await updateActiveCard(supabase, parsed.data, row, "Falha ao arquivar card");
  if (failed) return failed;

  revalidateArchive(parsed.data.boardId);
  return { ok: true };
}

export async function restoreCard(input) {
  const { supabase } = await requireUser();

  const parsed = cardIdsSchema.safeParse(input);
  if (!parsed.success) return invalidRequest(parsed, CARD_ID_MESSAGES);

  const { boardId, cardId } = parsed.data;
  const logMessage = "Falha ao restaurar card";

  let result;
  try {
    // Num quadro arquivado, o card voltaria sem aparecer em tela nenhuma.
    const board = await supabase
      .from("boards")
      .select("id")
      .eq("id", boardId)
      .is("archived_at", null)
      .maybeSingle();
    if (board.error) return failure(logMessage, board.error);
    if (!board.data) return { error: MESSAGES.boardUnavailable };

    // Por quê: não filtra por "arquivado". Se a resposta se perder na conexão, o
    // "Tentar de novo" encontra o card já restaurado e termina bem, em vez de dar erro.
    result = await supabase
      .from("cards")
      .update({ archived_at: null })
      .eq("id", cardId)
      .eq("board_id", boardId)
      .select("id");
  } catch (cause) {
    return failure(logMessage, cause);
  }

  if (result.error) return failure(logMessage, result.error);
  if (result.data.length === 0) return { error: MESSAGES.cardNotFound };

  revalidateArchive(boardId);
  return { ok: true };
}

// RN07: só apaga o que está no arquivo. O RLS já garante; o filtro repete a regra aqui.
// O banco leva junto comentários, checklists e registros de imagem.
// RN08: os arquivos saem antes do registro. Na ordem contrária, uma falha deixaria imagens
// no Storage sem nenhum card que levasse até elas.
export async function deleteCard(input) {
  const { supabase, userId } = await requireUser();

  const parsed = cardIdsSchema.safeParse(input);
  if (!parsed.success) return invalidRequest(parsed, CARD_ID_MESSAGES);

  const { boardId, cardId } = parsed.data;
  const logMessage = "Falha ao apagar card";

  let result;
  try {
    // Arquivo apagado não volta: confere antes se o card pode mesmo ser apagado.
    const archived = await supabase
      .from("cards")
      .select("id")
      .eq("id", cardId)
      .eq("board_id", boardId)
      .not("archived_at", "is", null);
    if (archived.error) return failure(logMessage, archived.error);
    if (archived.data.length === 0) return { error: MESSAGES.notArchived };

    await removeCardFiles(supabase, { userId, cardIds: archived.data.map(({ id }) => id) });

    result = await supabase
      .from("cards")
      .delete()
      .eq("id", cardId)
      .eq("board_id", boardId)
      .not("archived_at", "is", null)
      .select("id");
  } catch (cause) {
    return failure(logMessage, cause);
  }

  if (result.error) return failure(logMessage, result.error);
  if (result.data.length === 0) return { error: MESSAGES.notArchived };

  revalidateArchive(boardId);
  return { ok: true };
}
