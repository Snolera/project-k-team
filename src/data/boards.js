// Leitura dos quadros. Recebe o cliente de requireUser(), chamado pela página:
// assim a sessão é conferida uma vez e o RLS limita tudo aos dados da pessoa.

export async function listBoards(supabase, { context = null } = {}) {
  // cards(count) faz a contagem no banco, numa consulta só, em vez de trazer
  // todos os cards. O filtro "cards.archived_at" vale só para o que é contado.
  let query = supabase
    .from("boards")
    .select("id, name, context, cards(count)")
    .is("archived_at", null)
    .is("cards.archived_at", null)
    .order("created_at", { ascending: false });

  if (context) {
    query = query.eq("context", context);
  }

  const { data, error } = await query;

  if (error) {
    console.error("Falha ao listar quadros", { code: error.code });
    throw new Error("Não foi possível carregar os quadros.");
  }

  return data.map(({ cards, ...board }) => ({ ...board, cardCount: cards[0]?.count ?? 0 }));
}

function toCard({ checklists, attachments, ...card }) {
  const items = checklists.flatMap((checklist) => checklist.checklist_items);
  return {
    id: card.id,
    title: card.title,
    description: card.description ?? "",
    priority: card.priority,
    dueDate: card.due_date,
    completedAt: card.completed_at,
    createdAt: card.created_at,
    checklistDone: items.filter((item) => item.done_at).length,
    checklistTotal: items.length,
    imageCount: attachments[0]?.count ?? 0,
  };
}

// Quadro com as colunas em ordem e, em cada uma, os cards ativos (RF13).
// Devolve null se o quadro não existe, está arquivado ou é de outra pessoa: para
// quem pergunta, os três casos são iguais, e não revelamos que o quadro existe.
export async function getBoard(supabase, boardId) {
  // Duas consultas ao mesmo tempo, em vez de uma por coluna ou por card.
  const [board, cards] = await Promise.all([
    supabase
      .from("boards")
      // cards(count) sem filtro conta também os arquivados: eles impedem excluir a coluna (RN06).
      .select("id, name, context, board_columns(id, name, position, cards(count))")
      .eq("id", boardId)
      .is("archived_at", null)
      .maybeSingle(),
    supabase
      .from("cards")
      .select(
        // description vem junto (até 300 caracteres): o card abre sem outra consulta.
        "id, column_id, title, description, priority, due_date, completed_at, created_at, checklists(checklist_items(done_at)), attachments(count)",
      )
      .eq("board_id", boardId)
      .is("archived_at", null)
      .order("position")
      .order("created_at"),
  ]);

  const error = board.error ?? cards.error;
  if (error) {
    console.error("Falha ao abrir quadro", { code: error.code });
    throw new Error("Não foi possível carregar o quadro.");
  }
  if (!board.data) return null;

  const { board_columns: columns, ...rest } = board.data;

  return {
    ...rest,
    columns: columns
      // O id desempata posições iguais, na mesma ordem que moveColumn usa.
      .toSorted((a, b) => a.position - b.position || (a.id < b.id ? -1 : 1))
      .map((column) => ({
        id: column.id,
        name: column.name,
        totalCards: column.cards[0]?.count ?? 0,
        cards: cards.data.filter((card) => card.column_id === column.id).map(toCard),
      })),
  };
}
