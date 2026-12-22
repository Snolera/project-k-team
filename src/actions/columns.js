"use server";

import { revalidatePath } from "next/cache";
import { readFields } from "@/lib/forms";
import { requireUser } from "@/lib/supabase/auth";
import {
  createColumnSchema,
  deleteColumnSchema,
  moveColumnSchema,
  renameColumnSchema,
} from "@/validators/columns";

const MESSAGES = {
  generic: "Não foi possível salvar agora. Tente de novo.",
  boardNotFound: "Quadro não encontrado. Atualize a página.",
  notFound: "Coluna não encontrada. Atualize a página.",
  hasCards: "Esta coluna tem cards e não pode ser excluída. Atualize a página.",
};

// Código do Postgres para violação de chave estrangeira.
const FOREIGN_KEY_VIOLATION = "23503";

// Só o código vai para o log: nome da coluna e mensagem do banco ficam de fora.
// canRetry diz à tela se vale oferecer "Tentar de novo".
function failure(logMessage, error, values) {
  console.error(logMessage, { code: error?.code ?? "request_failed" });
  return { error: MESSAGES.generic, canRetry: true, ...(values && { values }) };
}

// Os ids vêm de campos escondidos: se não prestam, não há campo para mostrar o erro.
function invalid(parsed, values) {
  const { name, ...hidden } = parsed.error.flatten().fieldErrors;
  if (Object.keys(hidden).length > 0) return { error: MESSAGES.notFound, values };
  return { fieldErrors: { name }, values };
}

export async function createColumn(_previousState, formData) {
  const { supabase } = await requireUser();
  const values = readFields(formData, ["boardId", "name"]);

  const parsed = createColumnSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed, values);

  const { boardId, name } = parsed.data;
  const logMessage = "Falha ao criar coluna";

  let result;
  try {
    const last = await supabase
      .from("board_columns")
      .select("position")
      .eq("board_id", boardId)
      .order("position", { ascending: false })
      .limit(1);
    if (last.error) return failure(logMessage, last.error, values);

    const position = (last.data[0]?.position ?? -1) + 1;
    result = await supabase
      .from("board_columns")
      .insert({ board_id: boardId, name, position })
      .select("id");
  } catch (cause) {
    return failure(logMessage, cause, values);
  }

  // A chave estrangeira (board_id, user_id) recusa quadro apagado ou de outra pessoa.
  if (result.error?.code === FOREIGN_KEY_VIOLATION) {
    return { error: MESSAGES.boardNotFound, values };
  }
  if (result.error) return failure(logMessage, result.error, values);

  revalidatePath(`/quadros/${boardId}`);
  return { ok: true, columnId: result.data[0].id };
}

export async function renameColumn(_previousState, formData) {
  const { supabase } = await requireUser();
  const values = readFields(formData, ["boardId", "columnId", "name"]);

  const parsed = renameColumnSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed, values);

  const { boardId, columnId, name } = parsed.data;
  const logMessage = "Falha ao renomear coluna";

  let result;
  try {
    result = await supabase
      .from("board_columns")
      .update({ name })
      .eq("id", columnId)
      .eq("board_id", boardId)
      .select("id");
  } catch (cause) {
    return failure(logMessage, cause, values);
  }

  if (result.error) return failure(logMessage, result.error, values);
  if (result.data.length === 0) return { error: MESSAGES.notFound, values };

  revalidatePath(`/quadros/${boardId}`);
  return { ok: true };
}

export async function moveColumn(input) {
  const { supabase } = await requireUser();

  const parsed = moveColumnSchema.safeParse(input);
  if (!parsed.success) return { error: MESSAGES.notFound };

  const { boardId, columnId, direction } = parsed.data;
  const logMessage = "Falha ao mover coluna";

  try {
    // Por quê: a tela manda só a direção, e a ordem é lida do banco agora. Se ela
    // mandasse a lista pronta, uma aba antiga poderia gravar uma ordem desatualizada.
    const { data, error } = await supabase
      .from("board_columns")
      .select("id")
      .eq("board_id", boardId)
      .order("position")
      .order("id");
    if (error) return failure(logMessage, error);

    const ids = data.map((column) => column.id);
    const from = ids.indexOf(columnId);
    if (from === -1) return { error: MESSAGES.notFound };

    const to = direction === "left" ? from - 1 : from + 1;
    // Já está na ponta: não há o que gravar, só atualizar a tela.
    if (to >= 0 && to < ids.length) {
      [ids[from], ids[to]] = [ids[to], ids[from]];
      const result = await supabase.rpc("reorder_columns", {
        p_board_id: boardId,
        p_column_ids: ids,
      });
      if (result.error) return failure(logMessage, result.error);
    }
  } catch (cause) {
    return failure(logMessage, cause);
  }

  revalidatePath(`/quadros/${boardId}`);
  return { ok: true };
}

export async function deleteColumn(input) {
  const { supabase } = await requireUser();

  const parsed = deleteColumnSchema.safeParse(input);
  if (!parsed.success) return { error: MESSAGES.notFound };

  const { boardId, columnId } = parsed.data;
  const logMessage = "Falha ao excluir coluna";

  let result;
  try {
    result = await supabase
      .from("board_columns")
      .delete()
      .eq("id", columnId)
      .eq("board_id", boardId)
      .select("id");
  } catch (cause) {
    return failure(logMessage, cause);
  }

  // RN06: quem garante é o banco. Contar os cards antes de apagar deixaria uma
  // brecha para um card criado entre a contagem e a exclusão.
  if (result.error?.code === FOREIGN_KEY_VIOLATION) return { error: MESSAGES.hasCards };
  if (result.error) return failure(logMessage, result.error);
  if (result.data.length === 0) return { error: MESSAGES.notFound };

  revalidatePath(`/quadros/${boardId}`);
  return { ok: true };
}
