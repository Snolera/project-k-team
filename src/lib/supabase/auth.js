import { redirect } from "next/navigation";
import { LOGIN_PATH } from "@/lib/redirect";
import { createClient } from "./server";

// Use no começo de toda página e Server Action do app.
// Por quê: o proxy.js já barra quem não está logado, mas se o matcher dele
// deixar uma rota de fora, esta checagem ainda protege (doc 4.4).
// getClaims() confere a assinatura do token; getSession() só leria o cookie,
// que pode ter sido adulterado.
export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;

  if (error || !userId) {
    redirect(LOGIN_PATH);
  }

  return { supabase, userId };
}
