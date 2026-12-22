import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Tudo, menos arquivos do próprio Next e imagens estáticas. Sem essa exclusão,
    // a tela de login ficaria sem CSS e JS para quem ainda não entrou.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
