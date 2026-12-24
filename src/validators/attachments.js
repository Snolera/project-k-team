import { z } from "zod";
import { IMAGE_MESSAGES, IMAGE_NAME_MAX, IMAGE_TYPES } from "@/lib/attachments";

const NAME_INVALID = `Use um nome de arquivo com até ${IMAGE_NAME_MAX} caracteres`;

const ids = { boardId: z.uuid(), cardId: z.uuid(), attachmentId: z.uuid() };

export const attachmentIdsSchema = z.strictObject(ids);
export const createAttachmentSchema = z.strictObject({
  ...ids,
  fileName: z
    .string({ error: NAME_INVALID })
    .trim()
    .min(1, { error: NAME_INVALID })
    .max(IMAGE_NAME_MAX, { error: NAME_INVALID }),
  mimeType: z.enum(IMAGE_TYPES, { error: IMAGE_MESSAGES.type }),
});
