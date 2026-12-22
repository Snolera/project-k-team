// Constantes do quadro usadas na tela e no servidor. Ficam fora de validators/
// para a tela não levar o Zod inteiro para o navegador só por causa delas.
// Valores e limites iguais às restrições da tabela boards (migration 1).

export const BOARD_NAME_MAX = 80;

export const BOARD_CONTEXT_OPTIONS = [
  { value: "estudo", label: "Estudo" },
  { value: "venda", label: "Venda" },
  { value: "empresa", label: "Empresa" },
];

export const BOARD_CONTEXTS = BOARD_CONTEXT_OPTIONS.map((option) => option.value);

export function contextLabel(value) {
  return BOARD_CONTEXT_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

export function cardCountLabel(count) {
  if (count === 0) return "Nenhum card";
  return count === 1 ? "1 card" : `${count} cards`;
}

// Título da lista de quadros, para devolver o foco a ele.
export const BOARDS_TITLE_ID = "titulo-quadros";
