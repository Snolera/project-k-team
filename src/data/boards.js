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
