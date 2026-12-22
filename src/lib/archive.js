// Itens mostrados por aba do Arquivo, dos mais recentes para os mais antigos.
export const ARCHIVE_LIMIT = 100;

// Aba na URL (/arquivo?aba=quadros). Valor desconhecido vira "cards": é só um link.
export function parseArchiveTab(value) {
  return value === "quadros" ? "quadros" : "cards";
}
