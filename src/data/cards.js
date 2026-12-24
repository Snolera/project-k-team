import { ATTACHMENTS_BUCKET } from "@/lib/attachments";
import { SIGNED_URL_SECONDS } from "@/lib/cardFiles";
import { byPosition, CHECKLIST_SOURCES_LIMIT } from "@/lib/checklists";

// Link temporário de cada imagem, por caminho. Uma falha aqui não impede de abrir o card:
// a imagem fica sem link, e a tela oferece carregar de novo.
async function signUrls(supabase, paths) {
  if (paths.length === 0) return new Map();
  try {
    const { data, error } = await supabase.storage
      .from(ATTACHMENTS_BUCKET)
      .createSignedUrls(paths, SIGNED_URL_SECONDS);
    if (error) throw error;
    return new Map(data.map(({ path, signedUrl }) => [path, signedUrl]));
  } catch (cause) {
    console.error("Falha ao gerar links das imagens", { code: cause?.code ?? "request_failed" });
    return new Map();
  }
}

// Partes do card que só são lidas quando ele abre, para o quadro continuar leve.
// Devolve null se o card não existe, está arquivado, é de outro quadro ou de outra pessoa.
export async function getCardParts(supabase, { boardId, cardId }) {
  const { data, error } = await supabase
    .from("cards")
    .select(
      "id, checklists(id, title, position, checklist_items(id, content, position, done_at)), comments(id, body, created_at, updated_at), attachments(id, path, file_name, created_at)",
    )
    .eq("id", cardId)
    .eq("board_id", boardId)
    .is("archived_at", null)
    // Do mais novo para o mais antigo.
    .order("created_at", { referencedTable: "comments", ascending: false })
    // Na ordem em que foram anexadas.
    .order("created_at", { referencedTable: "attachments" })
    .maybeSingle();

  if (error) {
    console.error("Falha ao abrir card", { code: error.code });
    throw new Error("Não foi possível carregar o card.");
  }
  if (!data) return null;

  const urls = await signUrls(
    supabase,
    data.attachments.map(({ path }) => path),
  );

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
    images: data.attachments.map((image) => ({
      id: image.id,
      name: image.file_name,
      createdAt: image.created_at,
      url: urls.get(image.path) ?? null,
    })),
  };
}

// Cards de onde dá para copiar checklists: os que têm algum, de todos os quadros e também
// os arquivados. Só títulos e quantidades: os itens são lidos na hora de copiar.
export async function listChecklistSources(supabase, { cardId }) {
  const { data, error } = await supabase
    .from("cards")
    // checklists!inner: card sem checklist fica de fora.
    .select(
      "id, title, archived_at, boards!inner(name, archived_at), checklists!inner(id, title, position, checklist_items(count))",
    )
    .neq("id", cardId)
    .order("created_at", { ascending: false })
    .order("id")
    // Um a mais que o limite, para saber se ficou algum de fora.
    .limit(CHECKLIST_SOURCES_LIMIT + 1);

  if (error) {
    console.error("Falha ao listar cards com checklist", { code: error.code });
    throw new Error("Não foi possível carregar os cards.");
  }

  return {
    hasMore: data.length > CHECKLIST_SOURCES_LIMIT,
    cards: data.slice(0, CHECKLIST_SOURCES_LIMIT).map((card) => ({
      id: card.id,
      title: card.title,
      boardName: card.boards.name,
      archived: card.archived_at !== null || card.boards.archived_at !== null,
      checklists: card.checklists.toSorted(byPosition).map((checklist) => ({
        id: checklist.id,
        title: checklist.title,
        itemCount: checklist.checklist_items[0]?.count ?? 0,
      })),
    })),
  };
}
