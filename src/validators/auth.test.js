// @vitest-environment node
import { describe, expect, it } from "vitest";
import { loginSchema } from "./auth";

describe("loginSchema", () => {
  it("aceita e-mail e senha, tirando espaços do e-mail", () => {
    const result = loginSchema.safeParse({ email: "  ana@exemplo.com ", password: "segredo" });
    expect(result.success).toBe(true);
    expect(result.data).toEqual({ email: "ana@exemplo.com", password: "segredo" });
  });

  it("explica como corrigir um e-mail inválido", () => {
    const result = loginSchema.safeParse({ email: "ana@", password: "segredo" });
    expect(result.error.flatten().fieldErrors.email).toEqual([
      "Digite um e-mail válido, como ana@exemplo.com",
    ]);
  });

  it("pede a senha quando ela vem vazia", () => {
    const result = loginSchema.safeParse({ email: "ana@exemplo.com", password: "" });
    expect(result.error.flatten().fieldErrors.password).toEqual(["Digite sua senha"]);
  });

  it("recusa campos ausentes sem quebrar", () => {
    const result = loginSchema.safeParse({ email: null, password: null });
    expect(result.success).toBe(false);
  });
});
