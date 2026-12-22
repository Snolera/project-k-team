import { ARCHIVE_LIMIT } from "@/lib/archive";

// Leitura do Arquivo (RF11). Como em boards.js, recebe o cliente de requireUser(), e o
// RLS limita tudo aos dados da pessoa. Devolve { items, total }: a tela mostra no máximo
// ARCHIVE_LIMIT itens e usa o total para avisar que há mais.

async function readArchive(query, logMessage) {
  const { data, count, error } = await query
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false })
    // O id desempata datas iguais, para a ordem não mudar de uma carga para outra.
    .order("id")
    .limit(ARCHIVE_LIMIT);

  if (error) {
    console.error(logMessage, { code: error.code });
    throw new Error("Não foi possível carregar o arquivo.");
  }
  return { data, total: count ?? data.length };
}

export async function listArchivedCards(supabase) {
  const { data, total } = await readArchive(
    supabase
      .from("cards")
      .select("id, title, archived_at, boards(id, name, archived_at), board_columns(name)", {
        count: "exact",
      }),
    "Falha ao listar cards arquivados",
  );

  return {
    total,
    items: data.map(({ boards: board, board_columns: column, ...card }) => ({
      id: card.id,
      title: card.title,
      archivedAt: card.archived_at,
      boardId: board.id,
      boardName: board.name,
      boardArchived: board.archived_at !== null,
      columnName: column.name,
    })),
  };
}

export async function listArchivedBoards(supabase) {
  const { data, total } = await readArchive(
    // cards(count) sem filtro: apagar o quadro leva todos os cards, ativos e arquivados.
    supabase.from("boards").select("id, name, context, archived_at, cards(count)", {
      count: "exact",
    }),
    "Falha ao listar quadros arquivados",
  );

  return {
    total,
    items: data.map((board) => ({
      id: board.id,
      name: board.name,
      context: board.context,
      archivedAt: board.archived_at,
      cardCount: board.cards[0]?.count ?? 0,
    })),
  };
}
