import { listChecklistSources } from "@/data/cards";
import { requireUser } from "@/lib/supabase/auth";
import { cardIdsSchema } from "@/validators/cards";

// Dados da pessoa: nem o navegador nem um servidor no caminho podem guardar cópia.
const HEADERS = { "Cache-Control": "private, no-store" };

const reply = (body, status = 200) => Response.json(body, { status, headers: HEADERS });

// Cards de onde este card pode copiar checklists. Rota, e não Server Action, pelo mesmo
// motivo da rota do card: a leitura não espera o salvamento automático.
export async function GET(_request, { params }) {
  const { supabase } = await requireUser();

  const { quadroId, cardId } = await params;
  const parsed = cardIdsSchema.safeParse({ boardId: quadroId, cardId });
  if (!parsed.success) return reply({ error: "not_found" }, 404);

  try {
    return reply(await listChecklistSources(supabase, parsed.data));
  } catch {
    // listChecklistSources já registrou o código do erro no log.
    return reply({ error: "unavailable" }, 500);
  }
}
