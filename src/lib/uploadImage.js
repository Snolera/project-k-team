import { createAttachment } from "@/actions/attachments";
import { callAction } from "./actions";
import { ATTACHMENTS_BUCKET, IMAGE_NAME_MAX, imagePath } from "./attachments";
import { prepareImage } from "./prepareImage";

const FAILED = {
  error: "Não foi possível enviar. Confira sua conexão e tente de novo.",
  canRetry: true,
};
const SESSION = { error: "Sua sessão expirou. Entre de novo para enviar." };

// O arquivo já chegou numa tentativa anterior, em que só a resposta se perdeu.
const alreadySent = (error) => [error.status, Number(error.statusCode)].includes(409);

// toWellFormed: o corte pode partir um emoji ao meio, e o servidor recusaria o texto.
const cleanName = (name) => name.trim().slice(0, IMAGE_NAME_MAX).toWellFormed() || "imagem";

// Envia uma imagem direto do navegador ao Storage e pede ao servidor para registrar.
// Por quê direto: a Vercel limita o tamanho do que passa por ela.
// Repetir com o mesmo attachmentId é seguro: não duplica o arquivo nem o registro.
export async function uploadImage({ boardId, cardId, attachmentId, file }) {
  try {
    const { blob, mimeType, error: refused } = await prepareImage(file);
    if (refused) return { error: refused };

    // Carregado só aqui: o resto do app não usa o Supabase no navegador.
    const { createClient } = await import("./supabase/client");
    const supabase = createClient();
    const { data } = await supabase.auth.getSession();
    if (!data.session) return SESSION;

    const path = imagePath({ userId: data.session.user.id, cardId, attachmentId, mimeType });
    const { error } = await supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .upload(path, blob, { contentType: mimeType });
    if (error && !alreadySent(error)) return FAILED;

    const fileName = cleanName(file.name);
    return await callAction(createAttachment, { boardId, cardId, attachmentId, fileName, mimeType });
  } catch {
    return FAILED;
  }
}
