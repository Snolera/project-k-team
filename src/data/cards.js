// O id desempata posições iguais: a ordem não muda de uma carga para outra.
const byPosition = (a, b) => a.position - b.position || (a.id < b.id ? -1 : 1);

// Partes do card que só são lidas quando ele abre, para o quadro continuar leve.
// Devolve null se o card não existe, está arquivado, é de outro quadro ou de outra pessoa.
export async function getCardParts(supabase, { boardId, cardId }) {
  const { data, error } = await supabase
    .from("cards")
    .select("id, checklists(id, title, position, checklist_items(id, content, position, done_at))")
    .eq("id", cardId)
    .eq("board_id", boardId)
    .is("archived_at", null)
    .maybeSingle();

  if (error) {
    console.error("Falha ao abrir card", { code: error.code });
    throw new Error("Não foi possível carregar o card.");
  }
  if (!data) return null;

  return {
    checklists: data.checklists.toSorted(byPosition).map((checklist) => ({
      id: checklist.id,
      title: checklist.title,
      position: checklist.position,
      items: checklist.checklist_items.toSorted(byPosition).map((item) => ({
        id: item.id,
        content: item.content,
        position: item.position,
        done: item.done_at !== null,
      })),
    })),
  };
}
