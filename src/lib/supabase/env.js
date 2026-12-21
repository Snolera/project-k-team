import { z } from "zod";

// Por quê: o Next só envia NEXT_PUBLIC_* ao navegador quando o código lê
// process.env.NOME de forma literal. Ler process.env inteiro não funciona lá.
const processEnv = {
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
};

const schema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.url({ protocol: /^https?$/ }),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
    .string()
    .min(1)
    // Tudo que é NEXT_PUBLIC_ vai para o navegador. Chave secreta ali dá acesso
    // total ao banco, por cima do RLS (doc 3.1 e 5.5).
    .refine((key) => !key.startsWith("sb_secret_"), "não use a chave secreta no app"),
});

export function readSupabaseEnv(env = processEnv) {
  const result = schema.safeParse(env);

  if (!result.success) {
    // Mostra o nome da variável e o problema, nunca o valor.
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(
      `Configuração do Supabase inválida (${problems}). Confira o .env.local, modelo em .env.example.`,
    );
  }

  return {
    url: result.data.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: result.data.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  };
}
