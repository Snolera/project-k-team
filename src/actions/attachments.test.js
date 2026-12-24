// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fakeBucket, fakeQuery } from "@/test-utils/fakeSupabase";

const BOARD = "5b1f6f2e-8c1a-4e7b-9a43-2f0d6c1e9b10";
const CARD = "22222222-8c1a-4e7b-9a43-2f0d6c1e9b10";
const IMAGE = "33333333-8c1a-4e7b-9a43-2f0d6c1e9b10";
const PATH = `user-1/${CARD}/${IMAGE}.png`;
const URL = `https://storage.test/${PATH}`;
const CREATED = "2026-12-23T15:30:00Z";
const GENERIC = "Não foi possível salvar agora. Tente de novo.";
const CARD_NOT_FOUND = "Card não encontrado. Ele pode ter sido arquivado ou apagado.";
const WRONG_TYPE = "Este arquivo não é aceito. Use uma imagem PNG, JPG ou WEBP.";
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 99, 99];

const supabase = { from: vi.fn(), storage: { from: vi.fn() } };
const requireUser = vi.fn();
const fetchMock = vi.fn();

vi.mock("@/lib/supabase/auth", () => ({ requireUser: (...args) => requireUser(...args) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const { revalidatePath } = await import("next/cache");
const { createAttachment, deleteAttachment } = await import("./attachments");

const ids = { boardId: BOARD, cardId: CARD, attachmentId: IMAGE };
const create = (fields) =>
  createAttachment({ ...ids, fileName: "pix.png", mimeType: "image/png", ...fields });
const remove = (fields) => deleteAttachment({ ...ids, ...fields });

let bucket;
let cards;
let attachments;

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", fetchMock);
  requireUser.mockResolvedValue({ supabase, userId: "user-1" });
  bucket = fakeBucket([PATH]);
  cards = fakeQuery({ data: { id: CARD, attachments: [] }, error: null });
  attachments = fakeQuery({ data: [], error: null });
  // Só a gravação devolve a data; a leitura de refuse() devolve lista.
  attachments.insert.mockImplementation(() => {
    attachments.result = { data: { created_at: CREATED }, error: null };
    return attachments;
  });
  supabase.from.mockImplementation((table) => (table === "cards" ? cards : attachments));
  supabase.storage.from.mockReturnValue(bucket);
  fetchMock.mockImplementation(async () => new Response(Uint8Array.from(PNG)));
});

afterEach(() => vi.unstubAllGlobals());

describe.each([
  ["createAttachment", create],
  ["deleteAttachment", remove],
])("%s", (_name, run) => {
  it("leva ao login, sem tocar em nada, quando não há sessão", async () => {
    requireUser.mockRejectedValue(new Error("NEXT_REDIRECT:/login"));

    await expect(run()).rejects.toThrow("NEXT_REDIRECT:/login");
    expect(supabase.from).not.toHaveBeenCalled();
    expect(supabase.storage.from).not.toHaveBeenCalled();
  });

  it("recusa id inválido e campo a mais, como o caminho do arquivo", async () => {
    expect(await run({ cardId: "../x" })).toEqual({ error: CARD_NOT_FOUND });
    expect(await run({ attachmentId: "x" })).toHaveProperty("error");
    expect(await run({ path: "user-2/x/y.png" })).toEqual({ error: GENERIC });
    expect(supabase.from).not.toHaveBeenCalled();
    expect(supabase.storage.from).not.toHaveBeenCalled();
  });

  it("oferece nova tentativa e registra só o código quando o banco falha", async () => {
    const result = { data: null, error: { code: "PGRST000", message: "detalhe" } };
    cards.result = result;
    attachments.result = result;

    expect(await run()).toEqual({ error: GENERIC, canRetry: true });
    expect(console.error).toHaveBeenCalledWith(expect.any(String), { code: "PGRST000" });
    expect(bucket.files.has(PATH)).toBe(true);
  });
});

describe("createAttachment", () => {
  it("registra o arquivo da pasta da própria pessoa, com o tamanho lido no Storage", async () => {
    expect(await create()).toEqual({ ok: true, url: URL, createdAt: CREATED });
    expect(cards.eq).toHaveBeenCalledWith("board_id", BOARD);
    expect(cards.is).toHaveBeenCalledWith("archived_at", null);
    expect(attachments.insert).toHaveBeenCalledWith({
      id: IMAGE,
      card_id: CARD,
      path: PATH,
      file_name: "pix.png",
      mime_type: "image/png",
      size_bytes: 1000,
    });
    expect(fetchMock.mock.calls[0][1].headers).toEqual({ Range: "bytes=0-11" });
    expect(revalidatePath).toHaveBeenCalledWith(`/quadros/${BOARD}`);
  });

  it.each([
    ["conteúdo que não é imagem", () => fetchMock.mockResolvedValue(new Response("<html>")), WRONG_TYPE],
    ["arquivo grande demais", () => (bucket.size = 10 * 1024 * 1024 + 1), /10 MB/],
    ["card arquivado, apagado ou de outra pessoa", () => (cards.result.data = null), CARD_NOT_FOUND],
    [
      "card com 20 imagens",
      () => (cards.result.data.attachments = Array.from({ length: 20 }, (_, id) => ({ id }))),
      /limite/,
    ],
  ])("recusa e apaga o arquivo: %s", async (_name, arrange, message) => {
    arrange();

    expect(await create()).toEqual({ error: expect.stringMatching(message) });
    expect(bucket.files.has(PATH)).toBe(false);
    expect(attachments.insert).not.toHaveBeenCalled();
  });

  it("recusa tipo não aceito antes de tocar no Storage", async () => {
    expect(await create({ mimeType: "image/svg+xml" })).toEqual({ error: WRONG_TYPE });
    expect(supabase.storage.from).not.toHaveBeenCalled();
  });

  it("repetir depois de perder a resposta não duplica, mesmo com o card cheio", async () => {
    const others = Array.from({ length: 19 }, (_, id) => ({ id }));
    cards.result.data.attachments = [...others, { id: IMAGE, created_at: CREATED }];

    expect(await create()).toEqual({ ok: true, url: URL, createdAt: CREATED });
    expect(attachments.insert).not.toHaveBeenCalled();
  });

  it("não apaga o arquivo de uma imagem já registrada se o card foi arquivado", async () => {
    cards.result.data = null;
    attachments.result = { data: [{ id: IMAGE }], error: null };

    expect(await create()).toEqual({ error: CARD_NOT_FOUND });
    expect(bucket.files.has(PATH)).toBe(true);
  });

  it("mantém o arquivo quando a gravação falha, para repetir", async () => {
    attachments.insert.mockImplementation(() => {
      attachments.result = { data: null, error: { code: "PGRST000" } };
      return attachments;
    });

    expect(await create()).toEqual({ error: GENERIC, canRetry: true });
    expect(bucket.files.has(PATH)).toBe(true);
  });

  it("oferece nova tentativa quando o arquivo não pode ser lido", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 500 }));
    expect(await create()).toEqual({ error: GENERIC, canRetry: true });

    bucket.files.clear();
    expect(await create()).toEqual({ error: GENERIC, canRetry: true });
  });
});

describe("deleteAttachment", () => {
  beforeEach(() => {
    attachments.result = { data: { path: PATH }, error: null };
  });

  it("apaga o arquivo antes do registro", async () => {
    attachments.delete.mockImplementation(() => {
      expect(bucket.files.has(PATH)).toBe(false);
      return attachments;
    });

    expect(await remove()).toEqual({ ok: true });
    expect(attachments.delete).toHaveBeenCalledTimes(1);
    expect(attachments.eq).toHaveBeenCalledWith("id", IMAGE);
    expect(attachments.eq).toHaveBeenCalledWith("card_id", CARD);
    expect(revalidatePath).toHaveBeenCalledWith(`/quadros/${BOARD}`);
  });

  it("mantém o registro quando o arquivo não sai", async () => {
    bucket.remove.mockResolvedValue({ data: [], error: null });

    expect(await remove()).toEqual({ error: GENERIC, canRetry: true });
    expect(attachments.delete).not.toHaveBeenCalled();
  });

  it("repetir dá certo: sem o arquivo ou já sem o registro", async () => {
    bucket.files.clear();
    expect(await remove()).toEqual({ ok: true });
    expect(attachments.delete).toHaveBeenCalledTimes(1);

    attachments.result = { data: null, error: null };
    expect(await remove()).toEqual({ ok: true });
  });
});
