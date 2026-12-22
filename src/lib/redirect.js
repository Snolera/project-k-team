export const HOME_PATH = "/quadros";
export const LOGIN_PATH = "/login";

// Por quê: o "next" vem da URL e qualquer um pode montá-lo. Sem esta checagem,
// /login?next=https://site-falso levaria a pessoa para fora do app depois de entrar.
export function safeNextPath(value) {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return HOME_PATH;
  }

  // O navegador trata "\" como "/", então "/\site.com" vira "//site.com".
  // Resolver contra uma origem fictícia mostra se o caminho continua dentro do app.
  const base = "https://app.invalid";
  const url = new URL(value, base);
  if (url.origin !== base || url.pathname === LOGIN_PATH) {
    return HOME_PATH;
  }

  return `${url.pathname}${url.search}`;
}
