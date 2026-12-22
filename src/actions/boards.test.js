// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeQuery } from "@/test-utils/fakeSupabase";

const BOARD_ID = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";

const query = fakeQuery({ data: [], error: null });
const supabase = { from: vi.fn(() => query), rpc: vi.fn() };
const requireUser = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { revalidatePath } = await import("next/cache");
const {
  archiveBoard,
  changeBoardContext,
  createBoard,
  deleteBoard,
  renameBoard,
  restoreBoard,
} = await import("./boards");

function form(fields) {
  const data = new FormData();
  Object.entries(fields).forEach(([key, value]) => data.set(key, value));
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  requireUser.mockResolvedValue({ supabase, userId: "user-1" });
  query.result = { data: [{ id: BOARD_ID }], error: null };
});

describe("createBoard", () => {
  it("leva ao login, sem gravar, quando não há sessão", async () => {
    requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

    await expect(createBoard(null, form({ name: "Loja", context: "venda" }))).rejects.toThrow(
      "NEXT_REDIRECT:/login",
    );
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("devolve os erros dos campos sem chamar o banco", async () => {
    const state = await createBoard(null, form({ name: "  ", context: "pessoal" }));

    expect(state.fieldErrors).toEqual({
      name: ["Digite o nome do quadro"],
      context: ["Escolha um contexto"],
    });
    expect(state.values).toEqual({ name: "  ", context: "pessoal" });
    expect(supabase.rpc).not.toHaveBeenCalled();
  });

  it("trata campo ausente como vazio", async () => {
    const state = await createBoard(null, form({}));

    expect(state.fieldErrors.name).toEqual(["Digite o nome do quadro"]);
    expect(state.values).toEqual({ name: "", context: "" });
  });

  it("cria o quadro pela função create_board, atualiza a lista e devolve o id", async () => {
    supabase.rpc.mockResolvedValue({ data: BOARD_ID, error: null });

    const state = await createBoard(null, form({ name: " Loja de cursos ", context: "venda" }));

    expect(supabase.rpc).toHaveBeenCalledWith("create_board", {
      p_name: "Loja de cursos",
      p_context: "venda",
    });
    expect(revalidatePath).toHaveBeenCalledWith("/quadros");
    expect(state).toEqual({ ok: true, boardId: BOARD_ID });
  });

  it("mostra mensagem genérica e registra só o código quando o banco recusa", async () => {
    supabase.rpc.mockResolvedValue({ data: null, error: { code: "23514", message: "Loja" } });

    const state = await createBoard(null, form({ name: "Loja", context: "venda" }));

    expect(state).toEqual({
      error: "Não foi possível salvar agora. Tente de novo.",
      values: { name: "Loja", context: "venda" },
    });
    expect(console.error).toHaveBeenCalledWith("Falha ao criar quadro", { code: "23514" });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("mostra mensagem genérica quando a chamada falha", async () => {
    supabase.rpc.mockRejectedValue(new Error("fetch failed"));

    const state = await createBoard(null, form({ name: "Loja", context: "venda" }));

    expect(state.error).toBe("Não foi possível salvar agora. Tente de novo.");
  });
});

describe("renameBoard", () => {
  it("leva ao login, sem gravar, quando não há sessão", async () => {
    requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

    await expect(renameBoard(null, form({ boardId: BOARD_ID, name: "Novo" }))).rejects.toThrow(
      "NEXT_REDIRECT:/login",
    );
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("devolve erro do nome sem chamar o banco", async () => {
    const state = await renameBoard(null, form({ boardId: BOARD_ID, name: "a".repeat(81) }));

    expect(state.fieldErrors).toEqual({ name: ["Use até 80 caracteres"] });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("responde 'não encontrado' para id inválido, sem chamar o banco", async () => {
    const state = await renameBoard(null, form({ boardId: "abc", name: "Novo" }));

    expect(state.error).toBe("Quadro não encontrado. Atualize a página.");
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("renomeia só o quadro pedido e atualiza a lista", async () => {
    const state = await renameBoard(null, form({ boardId: BOARD_ID, name: " Novo nome " }));

    expect(supabase.from).toHaveBeenCalledWith("boards");
    expect(query.update).toHaveBeenCalledWith({ name: "Novo nome" });
    expect(query.eq).toHaveBeenCalledWith("id", BOARD_ID);
    expect(query.select).toHaveBeenCalledWith("id");
    expect(revalidatePath).toHaveBeenCalledWith("/quadros");
    expect(state).toEqual({ ok: true });
  });

  it("responde 'não encontrado' quando nenhuma linha muda (quadro de outra pessoa ou apagado)", async () => {
    query.result = { data: [], error: null };

    const state = await renameBoard(null, form({ boardId: BOARD_ID, name: "Novo" }));

    expect(state.error).toBe("Quadro não encontrado. Atualize a página.");
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("mostra mensagem genérica quando o banco falha", async () => {
    query.result = { data: null, error: { code: "PGRST000" } };

    const state = await renameBoard(null, form({ boardId: BOARD_ID, name: "Novo" }));

    expect(state.error).toBe("Não foi possível salvar agora. Tente de novo.");
    expect(console.error).toHaveBeenCalledWith("Falha ao renomear quadro", { code: "PGRST000" });
  });
});

describe("changeBoardContext", () => {
  it("devolve erro do contexto sem chamar o banco", async () => {
    const state = await changeBoardContext(null, form({ boardId: BOARD_ID, context: "x" }));

    expect(state.fieldErrors).toEqual({ context: ["Escolha um contexto"] });
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it("muda o contexto do quadro e atualiza a lista", async () => {
    const state = await changeBoardContext(null, form({ boardId: BOARD_ID, context: "empresa" }));

    expect(query.update).toHaveBeenCalledWith({ context: "empresa" });
    expect(query.eq).toHaveBeenCalledWith("id", BOARD_ID);
    expect(revalidatePath).toHaveBeenCalledWith("/quadros");
    expect(state).toEqual({ ok: true });
  });

  it("responde 'não encontrado' quando nenhuma linha muda", async () => {
    query.result = { data: [], error: null };

    const state = await changeBoardContext(null, form({ boardId: BOARD_ID, context: "empresa" }));

    expect(state.error).toBe("Quadro não encontrado. Atualize a página.");
  });
});

describe("arquivar, restaurar e apagar quadro", () => {
  const NOT_FOUND = "Quadro não encontrado. Atualize a página.";
  const NOT_ARCHIVED = "Este quadro não está mais no arquivo. Atualize a página.";

  it("arquiva só um quadro ativo", async () => {
    expect(await archiveBoard({ boardId: BOARD_ID })).toEqual({ ok: true });
    expect(query.update).toHaveBeenCalledWith({ archived_at: expect.stringMatching(/^\d{4}-/) });
    expect(query.is).toHaveBeenCalledWith("archived_at", null);
  });

  it("restaura, e repetir o pedido não dá erro", async () => {
    expect(await restoreBoard({ boardId: BOARD_ID })).toEqual({ ok: true });
    expect(query.update).toHaveBeenCalledWith({ archived_at: null });
    expect(query.is).not.toHaveBeenCalled();
  });

  it("apaga só um quadro arquivado (RN07)", async () => {
    expect(await deleteBoard({ boardId: BOARD_ID })).toEqual({ ok: true });
    expect(query.delete).toHaveBeenCalledTimes(1);
    expect(query.not).toHaveBeenCalledWith("archived_at", "is", null);
  });

  describe.each([
    ["archiveBoard", archiveBoard, NOT_FOUND, "Falha ao arquivar quadro"],
    ["restoreBoard", restoreBoard, NOT_FOUND, "Falha ao restaurar quadro"],
    ["deleteBoard", deleteBoard, NOT_ARCHIVED, "Falha ao apagar quadro"],
  ])("%s", (_name, run, notFound, logMessage) => {
    it("leva ao login, sem tocar no banco, quando não há sessão", async () => {
      requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

      await expect(run({ boardId: BOARD_ID })).rejects.toThrow("NEXT_REDIRECT:/login");
      expect(supabase.from).not.toHaveBeenCalled();
    });

    it("recusa pedido inválido sem chamar o banco", async () => {
      expect(await run({ boardId: "x" })).toEqual({ error: NOT_FOUND });
      expect(await run(undefined)).toEqual({ error: NOT_FOUND });
      expect(supabase.from).not.toHaveBeenCalled();
    });

    it("muda só o quadro pedido e atualiza a lista, o arquivo e o quadro", async () => {
      await run({ boardId: BOARD_ID });

      expect(query.eq.mock.calls).toEqual([["id", BOARD_ID]]);
      ["/quadros", "/arquivo", `/quadros/${BOARD_ID}`].forEach((path) =>
        expect(revalidatePath).toHaveBeenCalledWith(path),
      );
    });

    it("não diz que deu certo quando nenhuma linha muda", async () => {
      query.result = { data: [], error: null };

      expect(await run({ boardId: BOARD_ID })).toEqual({ error: notFound });
      expect(revalidatePath).not.toHaveBeenCalled();
    });

    it("oferece nova tentativa e registra só o código quando o banco falha", async () => {
      query.result = { data: null, error: { code: "PGRST000", message: "detalhe" } };

      expect(await run({ boardId: BOARD_ID })).toEqual({
        error: "Não foi possível salvar agora. Tente de novo.",
        canRetry: true,
      });
      expect(console.error).toHaveBeenCalledWith(logMessage, { code: "PGRST000" });
    });
  });
});
