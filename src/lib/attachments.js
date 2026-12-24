// Regras das imagens do card (RN09), iguais no navegador, no servidor e no banco (migrations 1 e 4).
// Fica fora de validators/ para a tela não levar o Zod para o navegador.
export const ATTACHMENTS_BUCKET = "attachments";
export const IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const IMAGE_NAME_MAX = 200;
export const IMAGES_PER_CARD = 20;

const EXTENSIONS = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
export const IMAGE_TYPES = Object.keys(EXTENSIONS);

export const IMAGE_MESSAGES = {
  type: "Este arquivo não é aceito. Use uma imagem PNG, JPG ou WEBP.",
  size: "Esta imagem passa de 10 MB. Envie uma menor.",
  limit: `Este card já tem ${IMAGES_PER_CARD} imagens, que é o limite. Exclua uma para enviar outra.`,
};

// O Storage só aceita arquivos dentro da pasta da própria pessoa.
export const imagePath = ({ userId, cardId, attachmentId, mimeType }) =>
  `${userId}/${cardId}/${attachmentId}.${EXTENSIONS[mimeType]}`;

// Quantos bytes do começo do arquivo bastam para reconhecer o formato.
export const SIGNATURE_BYTES = 12;

const startsWith = (bytes, signature, offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte);

// Por quê: extensão e tipo informado podem mentir (um .png pode ser uma página HTML).
// Cada formato começa sempre com os mesmos bytes. Devolve null para o que não é aceito.
export function detectImageType(bytes) {
  if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "image/png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "image/jpeg";
  // "RIFF", quatro bytes de tamanho e "WEBP".
  if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) {
    return "image/webp";
  }
  return null;
}
