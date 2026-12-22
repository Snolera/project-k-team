import { z } from "zod";
import { COMMENT_MAX } from "@/lib/comments";

const BODY_REQUIRED = "Digite o comentário";

const ids = { cardId: z.uuid(), commentId: z.uuid() };

const body = z
  .string({ error: BODY_REQUIRED })
  .trim()
  .min(1, { error: BODY_REQUIRED })
  .max(COMMENT_MAX, {
    error: `Use até ${COMMENT_MAX.toLocaleString("pt-BR")} caracteres no comentário`,
  });

export const createCommentSchema = z.strictObject({ ...ids, boardId: z.uuid(), body });
export const updateCommentSchema = z.strictObject({ ...ids, body });
export const commentIdsSchema = z.strictObject(ids);
