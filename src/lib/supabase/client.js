import { createBrowserClient } from "@supabase/ssr";
import { readSupabaseEnv } from "./env";

// Cliente para Client Components (ex.: envio de imagem direto ao bucket, doc 4.3).
// Usa a sessão do cookie; quem protege os dados é o RLS.
export function createClient() {
  const { url, publishableKey } = readSupabaseEnv();
  return createBrowserClient(url, publishableKey);
}
