import { BULK_ITEMS_MAX, CHECKLIST_ITEM_MAX } from "./checklists";

// Marcadores aceitos no começo da linha, que não fazem parte do texto do item.
// Por quê exigir espaço ou letra depois: "-5 graus", ".env" e "**negrito**" são texto.
const MARKERS = [
  /^(?:[-–—*+>]|#+|\.+|…)(?=\s|$|\[[\sxX]?\])/,
  /^(?:[-–—]|#+|\.{3}|…)(?=\p{L})/u,
  /^[•·▪●○◦‣]/,
  /^\d{1,3}[.)](?=\s|$)/,
];
const CHECKBOX = /^\[\s*([xX]?)\s*\](?!\()/;
// Linha só de enfeite, como "---" ou "***".
const ONLY_SYMBOLS = /^[-–—*+>#.…_=\s]*$/;

// Uma linha pode ter mais de um marcador, como em "- [ ] 1. Texto".
function parseLine(line) {
  let content = line.trim();
  let done = false;
  for (;;) {
    const checkbox = content.match(CHECKBOX);
    const marker = checkbox ?? MARKERS.map((regex) => content.match(regex)).find(Boolean);
    if (!marker) return { content: ONLY_SYMBOLS.test(content) ? "" : content, done };
    if (checkbox?.[1]) done = true;
    content = content.slice(marker[0].length).trim();
  }
}

// Texto colado em "Item em massa" → [{ line, content, done }], um por linha com texto.
// line: número da linha no campo, contando as vazias.
export function parseBulkItems(text) {
  return text
    .split(/\r\n|\r|\n/)
    .map((line, index) => ({ line: index + 1, ...parseLine(line) }))
    .filter(({ content }) => content !== "");
}

// Mensagem do primeiro problema, ou null.
export function bulkItemsError(items) {
  if (items.length === 0) return "Digite pelo menos um item";
  if (items.length > BULK_ITEMS_MAX) {
    return `São ${items.length} itens. Adicione até ${BULK_ITEMS_MAX} por vez.`;
  }
  const long = items.find(({ content }) => content.length > CHECKLIST_ITEM_MAX);
  if (!long) return null;
  // O começo do texto ajuda a achar: linha comprida ocupa várias no campo.
  return `A linha ${long.line} ("${long.content.slice(0, 30)}…") tem ${long.content.length} caracteres. Use até ${CHECKLIST_ITEM_MAX}.`;
}
