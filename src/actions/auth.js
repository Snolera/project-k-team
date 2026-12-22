"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { LOGIN_PATH, safeNextPath } from "@/lib/redirect";
import { loginSchema } from "@/validators/auth";

const MESSAGES = {
  invalid: "E-mail ou senha incorretos",
  rateLimit: "Muitas tentativas. Espere alguns minutos e tente de novo.",
  generic: "Não foi possível entrar agora. Tente de novo em instantes.",
};

// Por quê: uma mensagem só para e-mail ou senha errados. Dizer qual dos dois
// está errado ajuda quem tenta adivinhar a conta (HANDOFF, regra do login).
function loginErrorMessage(error) {
  if (error.code === "invalid_credentials") return MESSAGES.invalid;
  if (error.code === "over_request_rate_limit" || error.status === 429) return MESSAGES.rateLimit;
  return MESSAGES.generic;
}

export async function signIn(_previousState, formData) {
  const rawEmail = formData.get("email");
  const email = typeof rawEmail === "string" ? rawEmail : "";

  const parsed = loginSchema.safeParse({ email: rawEmail, password: formData.get("password") });
  if (!parsed.success) {
    return { fieldErrors: parsed.error.flatten().fieldErrors, email };
  }

  let error;
  try {
    const supabase = await createClient();
    ({ error } = await supabase.auth.signInWithPassword(parsed.data));
  } catch (cause) {
    error = { code: "request_failed", message: cause?.message };
  }

  if (error) {
    // Só o código do erro vai para o log: e-mail e senha nunca.
    if (error.code !== "invalid_credentials") {
      console.error("Falha no login", { code: error.code, status: error.status });
    }
    return { error: loginErrorMessage(error), email };
  }

  // redirect() interrompe a função lançando um aviso especial do Next,
  // por isso fica fora do try/catch.
  redirect(safeNextPath(formData.get("next")));
}

export async function signOut() {
  const supabase = await createClient();
  // scope "local": sai só deste aparelho. O celular continua logado se você
  // sair no computador, e vice-versa.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    console.error("Falha ao sair", { code: error.code });
  }
  redirect(LOGIN_PATH);
}
