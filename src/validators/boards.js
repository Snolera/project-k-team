import { z } from "zod";
import { BOARD_CONTEXTS, BOARD_NAME_MAX } from "@/lib/boards";

const NAME_REQUIRED = "Digite o nome do quadro";

const name = z
  .string({ error: NAME_REQUIRED })
  .trim()
  .min(1, { error: NAME_REQUIRED })
  .max(BOARD_NAME_MAX, { error: `Use até ${BOARD_NAME_MAX} caracteres` });

const context = z.enum(BOARD_CONTEXTS, { error: "Escolha um contexto" });

const boardId = z.uuid({ error: "Quadro inválido" });

export const boardIdSchema = z.strictObject({ boardId });
export const createBoardSchema = z.object({ name, context });
export const renameBoardSchema = z.object({ boardId, name });
export const changeBoardContextSchema = z.object({ boardId, context });

// Filtro da lista (?contexto=venda). Valor desconhecido vira "Todos" em vez de
// erro: é só um link, e um link velho não deve quebrar a página.
export function parseContextFilter(value) {
  return BOARD_CONTEXTS.includes(value) ? value : null;
}

// Id vindo da URL (/quadros/[quadroId]). Devolve null se não for um uuid: assim um
// endereço digitado errado vira "não encontrado", e não um erro do banco.
export function parseBoardId(value) {
  const parsed = boardId.safeParse(value);
  return parsed.success ? parsed.data : null;
}
