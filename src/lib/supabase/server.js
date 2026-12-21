import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { readSupabaseEnv } from "./env";

// Cliente para Server Components e Server Actions, com a sessão do usuário.
// Crie um por requisição: nunca guarde em variável global, senão sessões se misturam.
export async function createClient() {
  const { url, publishableKey } = readSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Server Component não pode gravar cookie. Tudo bem: o proxy.js (F2)
          // renova a sessão antes de a página rodar.
        }
      },
    },
  });
}
