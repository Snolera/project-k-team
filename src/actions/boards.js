"use server";

import { revalidatePath } from "next/cache";
import { removeCardFiles } from "@/lib/cardFiles";
import { readFields } from "@/lib/forms";
import { requireUser } from "@/lib/supabase/auth";
import {
  boardIdSchema,
  changeBoardContextSchema,
  createBoardSchema,
  renameBoardSchema,
} from "@/validators/boards";

const BOARDS_PATH = "/quadros";
const ARCHIVE_PATH = "/arquivo";

const MESSAGES = {
  generic: "Não foi possível salvar agora. Tente de novo.",
  notFound: "Quadro não encontrado. Atualize a página.",
  notArchived: "Este quadro não está mais no arquivo. Atualize a página.",
};

// Só o código vai para o log: nome do quadro e mensagem do banco ficam de fora.
function failure(logMessage, error, values) {
  console.error(logMessage, { code: error?.code ?? "request_failed" });
  return { error: MESSAGES.generic, values };
}

function invalid(parsed, values) {
  const { boardId, ...fieldErrors } = parsed.error.flatten().fieldErrors;
  // O id vem de um campo escondido, que a pessoa não edita. Se ele não presta,
  // a tela está desatualizada ou foi adulterada: não há campo para mostrar o erro.
  if (boardId) return { error: MESSAGES.notFound, values };
  return { fieldErrors, values };
}

export async function createBoard(_previousState, formData) {
  const { supabase } = await requireUser();
  const values = readFields(formData, ["name", "context"]);

  const parsed = createBoardSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed, values);

  let result;
  try {
    // create_board grava o quadro e as 3 colunas iniciais na mesma transação (RF03).
    result = await supabase.rpc("create_board", {
      p_name: parsed.data.name,
      p_context: parsed.data.context,
    });
  } catch (cause) {
    return failure("Falha ao criar quadro", cause, values);
  }

  if (result.error) return failure("Falha ao criar quadro", result.error, values);

  revalidatePath(BOARDS_PATH);
  return { ok: true, boardId: result.data };
}

async function updateBoard({ schema, keys, formData, logMessage }) {
  const { supabase } = await requireUser();
  const values = readFields(formData, keys);

  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed, values);

  const { boardId, ...changes } = parsed.data;

  let result;
  try {
    // .select("id") devolve as linhas alteradas. Lista vazia quer dizer que o RLS
    // escondeu o quadro (é de outra pessoa) ou que ele não existe mais.
    result = await supabase.from("boards").update(changes).eq("id", boardId).select("id");
  } catch (cause) {
    return failure(logMessage, cause, values);
  }

  if (result.error) return failure(logMessage, result.error, values);
  if (result.data.length === 0) return { error: MESSAGES.notFound, values };

  revalidatePath(BOARDS_PATH);
  return { ok: true };
}

export async function renameBoard(_previousState, formData) {
  return updateBoard({
    schema: renameBoardSchema,
    keys: ["boardId", "name"],
    formData,
    logMessage: "Falha ao renomear quadro",
  });
}

export async function changeBoardContext(_previousState, formData) {
  return updateBoard({
    schema: changeBoardContextSchema,
    keys: ["boardId", "context"],
    formData,
    logMessage: "Falha ao mudar contexto do quadro",
  });
}

// Arquivar, restaurar e apagar recebem só { boardId }, sem formulário.
// change(boards): a consulta que grava. notFound: o que dizer se nenhuma linha mudou.
// prepare: o que precisa dar certo antes de gravar; devolve false se o quadro não serve.
async function changeArchive({ input, prepare, change, notFound, logMessage }) {
  const { supabase, userId } = await requireUser();

  const parsed = boardIdSchema.safeParse(input);
  if (!parsed.success) return { error: MESSAGES.notFound };
  const { boardId } = parsed.data;

  let result;
  try {
    if (prepare && !(await prepare({ supabase, userId, boardId }))) return { error: notFound };
    result = await change(supabase.from("boards")).eq("id", boardId).select("id");
  } catch (cause) {
    return { error: failure(logMessage, cause).error, canRetry: true };
  }

  if (result.error) return { error: failure(logMessage, result.error).error, canRetry: true };
  // O banco não dá erro quando se recusa a mudar (RLS): só não muda nenhuma linha.
  if (result.data.length === 0) return { error: notFound };

  revalidatePath(BOARDS_PATH);
  revalidatePath(ARCHIVE_PATH);
  revalidatePath(`${BOARDS_PATH}/${boardId}`);
  return { ok: true };
}

export async function archiveBoard(input) {
  return changeArchive({
    input,
    change: (boards) =>
      boards.update({ archived_at: new Date().toISOString() }).is("archived_at", null),
    notFound: MESSAGES.notFound,
    logMessage: "Falha ao arquivar quadro",
  });
}

// Sem filtro de arquivado: se a resposta se perder, repetir o pedido termina bem.
export async function restoreBoard(input) {
  return changeArchive({
    input,
    change: (boards) => boards.update({ archived_at: null }),
    notFound: MESSAGES.notFound,
    logMessage: "Falha ao restaurar quadro",
  });
}

// O banco devolve no máximo 1000 linhas por consulta.
const CARDS_PAGE = 1000;

// Todos os cards do quadro, inclusive os arquivados.
async function listCardIds(supabase, boardId) {
  const ids = [];
  let page;
  do {
    const { data, error } = await supabase
      .from("cards")
      .select("id")
      .eq("board_id", boardId)
      .order("id")
      .range(ids.length, ids.length + CARDS_PAGE - 1);
    if (error) throw error;
    page = data;
    ids.push(...page.map(({ id }) => id));
  } while (page.length === CARDS_PAGE);
  return ids;
}

// RN08: os arquivos saem antes do registro. Na ordem contrária, uma falha deixaria imagens
// no Storage sem nenhum card que levasse até elas.
async function removeBoardFiles({ supabase, userId, boardId }) {
  // Arquivo apagado não volta: confere antes se o quadro pode mesmo ser apagado.
  const { data, error } = await supabase
    .from("boards")
    .select("id")
    .eq("id", boardId)
    .not("archived_at", "is", null);
  if (error) throw error;
  if (data.length === 0) return false;

  const cardIds = await listCardIds(supabase, boardId);
  await removeCardFiles(supabase, { userId, cardIds });
  return true;
}

// RN07: só apaga o que está no arquivo. O RLS já garante; o filtro repete a regra aqui.
// O banco leva junto colunas, cards e o conteúdo deles (chaves com on delete cascade).
export async function deleteBoard(input) {
  return changeArchive({
    input,
    prepare: removeBoardFiles,
    change: (boards) => boards.delete().not("archived_at", "is", null),
    notFound: MESSAGES.notArchived,
    logMessage: "Falha ao apagar quadro",
  });
}
