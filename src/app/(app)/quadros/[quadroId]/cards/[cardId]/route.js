import { getCardParts } from "@/data/cards";
import { requireUser } from "@/lib/supabase/auth";
import { cardIdsSchema } from "@/validators/cards";

// Dados da pessoa: nem o navegador nem um servidor no caminho podem guardar cópia.
const HEADERS = { "Cache-Control": "private, no-store" };

const reply = (body, status = 200) => Response.json(body, { status, headers: HEADERS });

// Checklists, comentários e imagens do card, lidos quando ele abre.
// Por quê uma rota, e não uma Server Action: as actions rodam uma de cada vez, e a
// leitura ficaria na fila atrás do salvamento automático.
// Sem sessão, a resposta é um redirecionamento para o login: quem chama precisa olhar
// response.redirected, porque o fetch segue o caminho sozinho e recebe a página de login.
export async function GET(_request, { params }) {
  const { supabase } = await requireUser();

  const { quadroId, cardId } = await params;
  const parsed = cardIdsSchema.safeParse({ boardId: quadroId, cardId });
  if (!parsed.success) return reply({ error: "not_found" }, 404);

  try {
    const parts = await getCardParts(supabase, parsed.data);
    return parts ? reply(parts) : reply({ error: "not_found" }, 404);
  } catch {
    // getCardParts já registrou o código do erro no log.
    return reply({ error: "unavailable" }, 500);
  }
}
