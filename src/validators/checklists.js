import { z } from "zod";
import {
  BULK_ITEMS_MAX,
  CHECKLIST_ITEM_MAX,
  CHECKLIST_TITLE_MAX,
  COPY_CHECKLISTS_MAX,
} from "@/lib/checklists";

const TITLE_REQUIRED = "Digite o título do checklist";
const CONTENT_REQUIRED = "Digite o texto do item";

const boardId = z.uuid();
const cardId = z.uuid();
const checklistId = z.uuid();
const itemId = z.uuid();

const title = z
  .string({ error: TITLE_REQUIRED })
  .trim()
  .min(1, { error: TITLE_REQUIRED })
  .max(CHECKLIST_TITLE_MAX, { error: `Use até ${CHECKLIST_TITLE_MAX} caracteres no título` });

const content = z
  .string({ error: CONTENT_REQUIRED })
  .trim()
  .min(1, { error: CONTENT_REQUIRED })
  .max(CHECKLIST_ITEM_MAX, { error: `Use até ${CHECKLIST_ITEM_MAX} caracteres no item` });

const list = { boardId, checklistId };
const item = { ...list, itemId };

export const createChecklistSchema = z.strictObject({ ...list, cardId, title });
export const renameChecklistSchema = z.strictObject({ ...list, title });
export const checklistIdsSchema = z.strictObject(list);

// sourceId: checklist de origem. checklistId: id da cópia, criado na tela.
export const copyChecklistsSchema = z.strictObject({
  boardId,
  cardId,
  copies: z
    .array(z.strictObject({ sourceId: z.uuid(), checklistId }))
    .min(1)
    .max(COPY_CHECKLISTS_MAX),
});

export const itemContentSchema = z.strictObject({ ...item, content });
export const createItemsSchema = z.strictObject({
  ...list,
  items: z
    .array(z.strictObject({ itemId, content, done: z.boolean() }))
    .min(1)
    .max(BULK_ITEMS_MAX),
});
export const restoreItemSchema = z.strictObject({
  ...item,
  content,
  // z.int32 é o tipo int do Postgres: acima disso o banco recusaria com erro genérico.
  position: z.int32().min(0),
  done: z.boolean(),
});
export const itemDoneSchema = z.strictObject({ ...item, done: z.boolean() });
export const itemIdsSchema = z.strictObject(item);
