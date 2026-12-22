// Limites e valores do card, usados na tela e no servidor. Ficam fora de validators/
// para a tela não levar o Zod para o navegador. O banco aceita descrição maior
// (10.000); o limite de 300 é do HANDOFF 3.
export const CARD_TITLE_MAX = 200;
export const CARD_DESCRIPTION_MAX = 300;
export const CARD_PRIORITIES = ["alta", "media", "baixa"];

// Datas do card. O prazo é só uma data ("2026-12-30"), sem hora nem fuso. Por isso
// não passa por new Date(), que leria meia-noite em UTC e no Brasil daria o dia anterior.

export function formatDueDate(dueDate) {
  const [year, month, day] = dueDate.split("-");
  return `${day}/${month}/${year}`;
}

// Data de hoje no fuso do aparelho, no mesmo formato do prazo.
export function localToday(now = new Date()) {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// Atrasado: prazo antes de hoje e não concluído. No dia do prazo ainda não está.
// Datas "AAAA-MM-DD" comparadas como texto já saem na ordem certa.
export function isLate({ dueDate, completedAt }, today) {
  return Boolean(today && dueDate && !completedAt && dueDate < today);
}

export const EMPTY_CARD = { title: "", description: "", priority: "media", dueDate: "" };

// Só os campos editáveis, no formato que os campos da tela usam ("" em vez de null).
export function toDraft({ title, description, priority, dueDate }) {
  return { title, description, priority, dueDate: dueDate ?? "" };
}

// O que falta gravar. Título vazio nunca entra: o anterior continua salvo. E sem
// título salvo o card ainda não existe, então os outros campos esperam por ele.
export function cardChanges(saved, draft) {
  const title = draft.title.trim();
  if (!saved.title && !title) return {};

  const changes = {};
  if (title && title !== saved.title) changes.title = title;
  ["description", "priority", "dueDate"].forEach((field) => {
    if (draft[field] !== saved[field]) changes[field] = draft[field];
  });
  return changes;
}

// Data de criação, no fuso do aparelho. Use só no navegador (ver useToday).
export function formatDate(timestamp) {
  return new Date(timestamp).toLocaleDateString("pt-BR");
}

export function formatTime(date) {
  return date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

// Data e hora no fuso do aparelho. Também só no navegador.
export function formatDateTime(timestamp) {
  return `${formatDate(timestamp)} às ${formatTime(new Date(timestamp))}`;
}
