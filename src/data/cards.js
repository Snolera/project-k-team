import { byPosition } from "@/lib/checklists";

// Partes do card que só são lidas quando ele abre, para o quadro continuar leve.
// Devolve null se o card não existe, está arquivado, é de outro quadro ou de outra pessoa.
export async function getCardParts(supabase, { boardId, cardId }) {
  const { data, error } = await supabase
    .from("cards")
    .select(
      "id, checklists(id, title, position, checklist_items(id, content, position, done_at)), comments(id, body, created_at, updated_at)",
    )
    .eq("id", cardId)
    .eq("board_id", boardId)
    .is("archived_at", null)
    // Do mais novo para o mais antigo.
    .order("created_at", { referencedTable: "comments", ascending: false })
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
    comments: data.comments.map((comment) => ({
      id: comment.id,
      body: comment.body,
      createdAt: comment.created_at,
      // Na criação, o banco grava as duas datas iguais. Só a edição muda updated_at.
      edited: comment.updated_at !== comment.created_at,
    })),
  };
}
