import { detectImageType, IMAGE_MAX_BYTES, IMAGE_MESSAGES, SIGNATURE_BYTES } from "./attachments";

const MAX_SIDE = 2560;
// Print de uma página inteira é estreito e muito comprido: reduzir deixaria o texto ilegível.
const LONG_SHAPE = 2.5;
const QUALITY = 0.9;

async function shrinkPhoto(file) {
  // Já vem na posição certa: o navegador aplica a rotação gravada pela câmera.
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = bitmap;
    const longest = Math.max(width, height);
    if (longest <= MAX_SIDE || longest / Math.min(width, height) > LONG_SHAPE) return file;

    const scale = MAX_SIDE / longest;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const context = canvas.getContext("2d");
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const smaller = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", QUALITY));
    return smaller && smaller.size < file.size ? smaller : file;
  } finally {
    bitmap.close();
  }
}

// Confere o arquivo escolhido e reduz fotos grandes. Devolve { blob, mimeType } ou { error }.
// Só JPG é reduzido: é o formato das fotos. PNG e WEBP costumam ser prints, que perdem nitidez.
export async function prepareImage(file) {
  const start = await file.slice(0, SIGNATURE_BYTES).arrayBuffer();
  const mimeType = detectImageType(new Uint8Array(start));
  if (!mimeType) return { error: IMAGE_MESSAGES.type };

  // Sem conseguir reduzir (memória do celular, por exemplo), segue com o original.
  const blob = mimeType === "image/jpeg" ? await shrinkPhoto(file).catch(() => file) : file;
  // O tamanho é conferido depois: uma foto de 12 MB pode caber no limite já reduzida.
  if (blob.size > IMAGE_MAX_BYTES) return { error: IMAGE_MESSAGES.size };
  return { blob, mimeType };
}
