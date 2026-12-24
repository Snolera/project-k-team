"use server";

import { revalidatePath } from "next/cache";
import {
  ATTACHMENTS_BUCKET,
  detectImageType,
  IMAGE_MAX_BYTES,
  IMAGE_MESSAGES,
  imagePath,
  IMAGES_PER_CARD,
  SIGNATURE_BYTES,
} from "@/lib/attachments";
import { removeFile, SIGNED_URL_SECONDS } from "@/lib/cardFiles";
import { deleteRow, FOREIGN_KEY_VIOLATION, MESSAGES, perform } from "@/lib/serverActions";
import { attachmentIdsSchema, createAttachmentSchema } from "@/validators/attachments";

const READ_TIMEOUT_MS = 10_000;

// O quadro mostra a quantidade de imagens de cada card.
const refreshBoard = (boardId) => revalidatePath(`/quadros/${boardId}`);

// Lê só o começo do arquivo: basta para saber o formato, sem trazer até 10 MB para cá.
async function readSignature(url) {
  const response = await fetch(url, {
    headers: { Range: `bytes=0-${SIGNATURE_BYTES - 1}` },
    cache: "no-store",
    signal: AbortSignal.timeout(READ_TIMEOUT_MS),
  });
  if (!response.ok) throw Object.assign(new Error("Leitura recusada"), { code: response.status });

  const reader = response.body.getReader();
  const bytes = [];
  while (bytes.length < SIGNATURE_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes.push(...value.subarray(0, SIGNATURE_BYTES - bytes.length));
  }
  // Se o servidor ignorar o Range e mandar tudo, para por aqui.
  await reader.cancel();
  return bytes;
}

// Recusa a imagem e apaga o arquivo enviado. Falhar aqui não muda a resposta: a sobra sai
// quando o card for apagado de vez (RN08).
async function refuse(supabase, path, error) {
  try {
    // Por quê: num pedido repetido, a imagem pode já estar registrada (e o card, arquivado).
    // Apagar o arquivo deixaria um registro sem imagem.
    const registered = await supabase.from("attachments").select("id").eq("path", path);
    if (!registered.error && registered.data.length === 0) {
      await removeFile(supabase.storage.from(ATTACHMENTS_BUCKET), path);
    }
  } catch (cause) {
    console.error("Falha ao limpar imagem recusada", { code: cause?.code ?? "request_failed" });
  }
  return { error };
}

// Registra uma imagem que o navegador já enviou ao Storage. O caminho é montado aqui, com o
// id da sessão: a tela não escolhe qual arquivo registrar.
// O id vem da tela: repetir o pedido encontra a imagem já registrada, em vez de duplicar.
export async function createAttachment(input) {
  return perform(
    createAttachmentSchema,
    input,
    "Falha ao registrar imagem",
    async (supabase, { boardId, cardId, attachmentId, fileName, mimeType }, userId) => {
      const path = imagePath({ userId, cardId, attachmentId, mimeType });
      const bucket = supabase.storage.from(ATTACHMENTS_BUCKET);

      const card = await supabase
        .from("cards")
        .select("id, attachments(id, created_at)")
        .eq("id", cardId)
        .eq("board_id", boardId)
        .is("archived_at", null)
        .maybeSingle();
      if (card.error) return { dbError: card.error };
      if (!card.data) return refuse(supabase, path, MESSAGES.cardNotFound);

      const existing = card.data.attachments.find(({ id }) => id === attachmentId);
      if (!existing && card.data.attachments.length >= IMAGES_PER_CARD) {
        return refuse(supabase, path, IMAGE_MESSAGES.limit);
      }

      const signed = await bucket.createSignedUrl(path, SIGNED_URL_SECONDS);
      if (signed.error) return { dbError: signed.error };
      const { signedUrl: url } = signed.data;
      if (existing) return { ok: true, url, createdAt: existing.created_at };

      const [info, signature] = await Promise.all([bucket.info(path), readSignature(url)]);
      if (info.error) return { dbError: info.error };
      const { size } = info.data;
      if (size > IMAGE_MAX_BYTES) return refuse(supabase, path, IMAGE_MESSAGES.size);
      if (detectImageType(signature) !== mimeType) {
        return refuse(supabase, path, IMAGE_MESSAGES.type);
      }

      const { data, error } = await supabase
        .from("attachments")
        .insert({
          id: attachmentId,
          card_id: cardId,
          path,
          file_name: fileName,
          mime_type: mimeType,
          size_bytes: size,
        })
        .select("created_at")
        .maybeSingle();
      if (error?.code === FOREIGN_KEY_VIOLATION) {
        return refuse(supabase, path, MESSAGES.cardNotFound);
      }
      // Outra falha não apaga o arquivo: "Tentar de novo" aproveita o que já foi enviado.
      if (error) return { dbError: error };

      refreshBoard(boardId);
      return { ok: true, url, createdAt: data.created_at };
    },
  );
}

// O arquivo sai antes do registro. Se o registro falhar, a imagem continua na lista e dá
// para repetir; na ordem contrária, o arquivo ficaria perdido no Storage.
export async function deleteAttachment(input) {
  return perform(
    attachmentIdsSchema,
    input,
    "Falha ao excluir imagem",
    async (supabase, { boardId, cardId, attachmentId }) => {
      const found = await supabase
        .from("attachments")
        .select("path")
        .eq("id", attachmentId)
        .eq("card_id", cardId)
        .maybeSingle();
      if (found.error) return { dbError: found.error };
      // Já excluída: também é sucesso.
      if (!found.data) return { ok: true };

      await removeFile(supabase.storage.from(ATTACHMENTS_BUCKET), found.data.path);

      const result = await deleteRow(
        supabase.from("attachments").delete().eq("id", attachmentId).eq("card_id", cardId),
      );
      if (result.ok) refreshBoard(boardId);
      return result;
    },
  );
}
