import { z } from "zod";
import { CARD_DESCRIPTION_MAX, CARD_PRIORITIES, CARD_TITLE_MAX } from "@/lib/cards";

const TITLE_REQUIRED = "Digite o título do card";
const INVALID_DATE = "Digite uma data válida";

const boardId = z.uuid();
const cardId = z.uuid();
const columnId = z.uuid();

const title = z
  .string({ error: TITLE_REQUIRED })
  .trim()
  .min(1, { error: TITLE_REQUIRED })
  .max(CARD_TITLE_MAX, { error: `Use até ${CARD_TITLE_MAX} caracteres no título` });

// Campo vazio na tela vira null no banco: "sem descrição" e "sem prazo".
const description = z
  .string()
  .max(CARD_DESCRIPTION_MAX, { error: `Use até ${CARD_DESCRIPTION_MAX} caracteres na descrição` })
  .transform((value) => (value.trim() ? value : null));

const dueDate = z
  .union([z.literal(""), z.iso.date({ error: INVALID_DATE })])
  .transform((value) => value || null);

export const createCardSchema = z.object({ boardId, columnId, title });

// O salvamento automático manda só o que mudou. strictObject recusa campo a mais,
// para esta action nunca alterar coluna, posição ou arquivamento.
export const updateCardSchema = z.strictObject({
  boardId,
  cardId,
  changes: z
    .strictObject({
      title: title.optional(),
      description: description.optional(),
      priority: z.enum(CARD_PRIORITIES, { error: "Escolha uma prioridade" }).optional(),
      dueDate: dueDate.optional(),
    })
    .refine((changes) => Object.keys(changes).length > 0),
});
