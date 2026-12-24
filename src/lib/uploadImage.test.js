import { beforeEach, expect, it, vi } from "vitest";

const { createAttachment, prepareImage, upload, getSession } = vi.hoisted(() => ({
  createAttachment: vi.fn(),
  prepareImage: vi.fn(),
  upload: vi.fn(),
  getSession: vi.fn(),
}));
vi.mock("@/actions/attachments", () => ({ createAttachment }));
vi.mock("./prepareImage", () => ({ prepareImage }));
vi.mock("./supabase/client", () => ({
  createClient: () => ({ auth: { getSession }, storage: { from: () => ({ upload }) } }),
}));

const { uploadImage } = await import("./uploadImage");
const blob = new Blob(["x"]);
const run = (name = "pix.png") =>
  uploadImage({ boardId: "b", cardId: "c", attachmentId: "a", file: { name } });

beforeEach(() => {
  vi.resetAllMocks();
  prepareImage.mockResolvedValue({ blob, mimeType: "image/png" });
  getSession.mockResolvedValue({ data: { session: { user: { id: "u" } } } });
  upload.mockResolvedValue({ error: null });
  createAttachment.mockResolvedValue({ ok: true, url: "link", createdAt: "x" });
});

it("envia à pasta da pessoa e depois registra", async () => {
  expect(await run()).toEqual({ ok: true, url: "link", createdAt: "x" });
  expect(upload).toHaveBeenCalledWith("u/c/a.png", blob, { contentType: "image/png" });
  expect(createAttachment).toHaveBeenCalledWith({
    boardId: "b",
    cardId: "c",
    attachmentId: "a",
    fileName: "pix.png",
    mimeType: "image/png",
  });
});

it("ao repetir, o arquivo que já chegou só é registrado", async () => {
  upload.mockResolvedValue({ error: { status: 400, statusCode: "409" } });
  expect(await run()).toMatchObject({ ok: true });
});

it("falha de envio pode ser repetida e não registra nada", async () => {
  upload.mockResolvedValueOnce({ error: { status: 500 } });
  expect(await run()).toMatchObject({ canRetry: true });
  prepareImage.mockRejectedValueOnce(new Error("arquivo sumiu"));
  expect(await run()).toMatchObject({ canRetry: true });
  expect(createAttachment).not.toHaveBeenCalled();
});

it("não envia arquivo recusado nem sem sessão", async () => {
  prepareImage.mockResolvedValueOnce({ error: "tipo" });
  expect(await run()).toEqual({ error: "tipo" });
  getSession.mockResolvedValueOnce({ data: { session: null } });
  expect(await run()).toEqual({ error: expect.stringContaining("sessão expirou") });
  expect(upload).not.toHaveBeenCalled();
});

it("corta nome longo sem quebrar emoji", async () => {
  await run(`${"a".repeat(199)}😀.png`);
  const { fileName } = createAttachment.mock.calls[0][0];
  expect(fileName).toHaveLength(200);
  expect(fileName.isWellFormed()).toBe(true);
});
