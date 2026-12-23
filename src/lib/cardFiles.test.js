// @vitest-environment node
import { expect, it, vi } from "vitest";
import { fakeBucket } from "@/test-utils/fakeSupabase";
import { removeCardFiles } from "./cardFiles";

const USER = "user-1";

function setup(paths) {
  const bucket = fakeBucket(paths);
  const supabase = { storage: { from: vi.fn(() => bucket) } };
  return { bucket, supabase, run: (cardIds) => removeCardFiles(supabase, { userId: USER, cardIds }) };
}

it("apaga só os arquivos dos cards pedidos", async () => {
  const { bucket, supabase, run } = setup([
    "user-1/a/1.png",
    "user-1/a/2.png",
    "user-1/b/1.png",
    "user-1/outro/1.png",
    "user-2/a/1.png",
  ]);

  await run(["a", "b", "sem-arquivo"]);

  expect(supabase.storage.from).toHaveBeenCalledWith("attachments");
  expect([...bucket.files]).toEqual(["user-1/outro/1.png", "user-2/a/1.png"]);
});

it("não pede exclusão quando não há arquivos ou cards", async () => {
  const { bucket, run } = setup([]);

  await run(["a"]);
  await run([]);

  expect(bucket.remove).not.toHaveBeenCalled();
});

it("passa por todas as páginas da listagem", async () => {
  const { bucket, run } = setup(Array.from({ length: 2001 }, (_, n) => `user-1/a/${n}.png`));

  await run(["a"]);

  expect(bucket.files.size).toBe(0);
  bucket.remove.mock.calls.forEach(([paths]) => expect(paths.length).toBeLessThanOrEqual(1000));
});

it("falha quando a listagem ou a exclusão falha", async () => {
  const { bucket, run } = setup(["user-1/a/1.png"]);

  bucket.listError = new Error("lista");
  await expect(run(["a"])).rejects.toThrow("lista");

  bucket.listError = null;
  bucket.removeError = new Error("exclusão");
  await expect(run(["a"])).rejects.toThrow("exclusão");
});

it("falha quando o Storage responde bem, mas não apaga tudo", async () => {
  const { bucket, run } = setup(["user-1/a/1.png"]);
  bucket.remove.mockResolvedValue({ data: [], error: null });

  await expect(run(["a"])).rejects.toMatchObject({ code: "files_left" });
});
