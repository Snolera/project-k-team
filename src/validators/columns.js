import { z } from "zod";
import { COLUMN_NAME_MAX } from "@/lib/columns";

const NAME_REQUIRED = "Digite o nome da coluna";

const name = z
  .string({ error: NAME_REQUIRED })
  .trim()
  .min(1, { error: NAME_REQUIRED })
  .max(COLUMN_NAME_MAX, { error: `Use até ${COLUMN_NAME_MAX} caracteres` });

const boardId = z.uuid();
const columnId = z.uuid();

export const createColumnSchema = z.object({ boardId, name });
export const renameColumnSchema = z.object({ boardId, columnId, name });
export const moveColumnSchema = z.object({
  boardId,
  columnId,
  direction: z.enum(["left", "right"]),
});
export const deleteColumnSchema = z.object({ boardId, columnId });
