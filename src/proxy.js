import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request) {
  return updateSession(request);
}

export const config = {
  matcher: [
    // Tudo, menos arquivos do próprio Next e imagens estáticas. Sem essa exclusão,
    // a tela de login ficaria sem CSS e JS para quem ainda não entrou.
    // A landing também fica de fora: é pública e não depende do Supabase. O ".+" no
    // fim deixa passar só a "/"; robots.txt e sitemap.xml precisam abrir sem login.
    "/((?!robots\\.txt$|sitemap\\.xml$|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).+)",
  ],
};
