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
