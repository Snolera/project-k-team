import { describe, expect, it } from "vitest";
import {
  changeBoardContextSchema,
  createBoardSchema,
  parseContextFilter,
  renameBoardSchema,
} from "./boards";

const BOARD_ID = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";

describe("createBoardSchema", () => {
  it("aceita nome e contexto válidos e tira os espaços das pontas do nome", () => {
    const parsed = createBoardSchema.parse({ name: "  Loja de cursos  ", context: "venda" });

    expect(parsed).toEqual({ name: "Loja de cursos", context: "venda" });
  });

  it("recusa nome vazio ou só com espaços", () => {
    const result = createBoardSchema.safeParse({ name: "   ", context: "estudo" });

    expect(result.error.flatten().fieldErrors.name).toEqual(["Digite o nome do quadro"]);
  });

  it("recusa nome com mais de 80 caracteres", () => {
    const result = createBoardSchema.safeParse({ name: "a".repeat(81), context: "estudo" });

    expect(result.error.flatten().fieldErrors.name).toEqual(["Use até 80 caracteres"]);
  });

  it("aceita nome com exatamente 80 caracteres", () => {
    expect(createBoardSchema.safeParse({ name: "a".repeat(80), context: "empresa" }).success).toBe(
      true,
    );
  });

  it("recusa contexto fora da lista", () => {
    const result = createBoardSchema.safeParse({ name: "Loja", context: "pessoal" });

    expect(result.error.flatten().fieldErrors.context).toEqual(["Escolha um contexto"]);
  });
});

describe("renameBoardSchema", () => {
  it("aceita id e nome válidos", () => {
    expect(renameBoardSchema.parse({ boardId: BOARD_ID, name: " Novo " })).toEqual({
      boardId: BOARD_ID,
      name: "Novo",
    });
  });

  it("recusa id que não é uuid", () => {
    const result = renameBoardSchema.safeParse({ boardId: "1", name: "Novo" });

    expect(result.success).toBe(false);
    expect(result.error.flatten().fieldErrors.boardId).toBeDefined();
  });
});

describe("changeBoardContextSchema", () => {
  it("aceita id e contexto válidos", () => {
    expect(changeBoardContextSchema.parse({ boardId: BOARD_ID, context: "empresa" })).toEqual({
      boardId: BOARD_ID,
      context: "empresa",
    });
  });
});

describe("parseContextFilter", () => {
  it("devolve o contexto quando é um dos três", () => {
    expect(parseContextFilter("venda")).toBe("venda");
  });

  it("devolve null para valor ausente, desconhecido ou repetido na URL", () => {
    expect(parseContextFilter(undefined)).toBeNull();
    expect(parseContextFilter("todos")).toBeNull();
    expect(parseContextFilter(["venda", "estudo"])).toBeNull();
  });
});
