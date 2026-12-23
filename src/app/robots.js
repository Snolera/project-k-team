import { SITE_URL } from "@/lib/site";

// O app não é bloqueado aqui: o buscador precisa abrir a página para ler o noindex (RNF08).
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
