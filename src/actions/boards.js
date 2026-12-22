"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/auth";
import {
  changeBoardContextSchema,
  createBoardSchema,
  renameBoardSchema,
} from "@/validators/boards";

const BOARDS_PATH = "/quadros";

const MESSAGES = {
  generic: "Não foi possível salvar agora. Tente de novo.",
  notFound: "Quadro não encontrado. Atualize a página.",
};

function readFields(formData, keys) {
  return Object.fromEntries(
    keys.map((key) => {
      const value = formData.get(key);
      return [key, typeof value === "string" ? value : ""];
    }),
  );
}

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
