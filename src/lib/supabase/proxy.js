import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { HOME_PATH, LOGIN_PATH } from "@/lib/redirect";
import { readSupabaseEnv } from "./env";

// Decide para onde mandar a pessoa. Separado para ser testado sem rede.
export function routeDecision(pathname, isLoggedIn) {
  const isLoginPage = pathname === LOGIN_PATH || pathname.startsWith(`${LOGIN_PATH}/`);

  if (!isLoggedIn && !isLoginPage) return { redirectTo: LOGIN_PATH, keepNext: true };
  if (isLoggedIn && isLoginPage) return { redirectTo: HOME_PATH };
  return null;
}

// Roda antes de cada página: renova o token no cookie e barra quem não está logado.
export async function updateSession(request) {
  const { url, publishableKey } = readSupabaseEnv();
  let response = NextResponse.next({ request });
  let cacheHeaders = {};

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        // O cookie novo vai para a requisição (a página já lê o token renovado)
        // e para a resposta (o navegador guarda o token renovado).
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
        // Por quê: resposta que grava cookie de sessão não pode ficar em cache,
        // senão o token de uma pessoa poderia ser entregue a outra.
        cacheHeaders = headers ?? {};
        Object.entries(cacheHeaders).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // Não coloque código entre createServerClient e getClaims: é aqui que o token
  // é conferido e, se preciso, renovado.
  const { data } = await supabase.auth.getClaims();
  const decision = routeDecision(request.nextUrl.pathname, Boolean(data?.claims?.sub));

  if (!decision) return response;

  const target = request.nextUrl.clone();
  target.pathname = decision.redirectTo;
  target.search = "";
  if (decision.keepNext) {
    target.searchParams.set("next", `${request.nextUrl.pathname}${request.nextUrl.search}`);
  }

  // O redirecionamento precisa levar o cookie renovado; sem isso a pessoa
  // perderia a sessão no caminho.
  const redirect = NextResponse.redirect(target);
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  Object.entries(cacheHeaders).forEach(([key, value]) => redirect.headers.set(key, value));
  return redirect;
}
