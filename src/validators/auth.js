import { z } from "zod";

// A tela ajuda a pessoa; quem garante é este schema, que roda no servidor.
export const loginSchema = z.object({
  email: z
    .string({ error: "Digite seu e-mail" })
    .trim()
    .pipe(z.email({ error: "Digite um e-mail válido, como ana@exemplo.com" })),
  password: z.string({ error: "Digite sua senha" }).min(1, { error: "Digite sua senha" }),
});
