// @vitest-environment node
import { describe, expect, it } from "vitest";
import { readSupabaseEnv } from "./env";

const valid = {
  NEXT_PUBLIC_SUPABASE_URL: "https://abcd.supabase.co",
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_123",
};

describe("readSupabaseEnv", () => {
  it("devolve endereço e chave quando as duas variáveis existem", () => {
    expect(readSupabaseEnv(valid)).toEqual({
      url: "https://abcd.supabase.co",
      publishableKey: "sb_publishable_123",
    });
  });

  it("explica qual variável falta, sem mostrar valores", () => {
    expect(() =>
      readSupabaseEnv({ NEXT_PUBLIC_SUPABASE_URL: valid.NEXT_PUBLIC_SUPABASE_URL }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });

  it("recusa endereço que não é URL", () => {
    expect(() =>
      readSupabaseEnv({ ...valid, NEXT_PUBLIC_SUPABASE_URL: "abcd.supabase" }),
    ).toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it("recusa chave secreta no lugar da pública", () => {
    expect(() =>
      readSupabaseEnv({ ...valid, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_secret_123" }),
    ).toThrow(/chave secreta/);
  });
});
