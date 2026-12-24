import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { prepareImage } from "./prepareImage";

const JPG = [0xff, 0xd8, 0xff, 0xe0];
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const MB = 1024 * 1024;

const file = (bytes, size = 1000, name = "foto") => {
  const content = new Uint8Array(size);
  content.set(bytes);
  return new File([content], name);
};

let canvas;
const photo = (width, height) =>
  vi.stubGlobal("createImageBitmap", vi.fn(async () => ({ width, height, close: vi.fn() })));

beforeEach(() => {
  canvas = {
    getContext: () => ({ drawImage: vi.fn() }),
    toBlob: (done) => done(new Blob(["menor"], { type: "image/jpeg" })),
  };
  const create = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation((tag) =>
    tag === "canvas" ? canvas : create(tag),
  );
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("reduz a foto grande para 2560px no lado maior, mesmo acima de 10 MB", async () => {
  photo(4000, 3000);
  const result = await prepareImage(file(JPG, 11 * MB));

  expect(canvas).toMatchObject({ width: 2560, height: 1920 });
  expect(result.mimeType).toBe("image/jpeg");
  expect(result.blob.size).toBe(5);
});

it.each([
  ["foto pequena", 1200, 900],
  ["print comprido de página inteira", 1200, 9000],
])("não mexe em %s", async (_name, width, height) => {
  photo(width, height);
  const original = file(JPG);
  expect((await prepareImage(original)).blob).toBe(original);
});

it("não reduz PNG e segue com o original se a redução falhar", async () => {
  vi.stubGlobal("createImageBitmap", vi.fn().mockRejectedValue(new Error("memória")));
  const print = file(PNG);
  const picture = file(JPG);

  expect(await prepareImage(print)).toEqual({ blob: print, mimeType: "image/png" });
  expect(createImageBitmap).not.toHaveBeenCalled();
  expect((await prepareImage(picture)).blob).toBe(picture);
});

it("recusa pelo conteúdo, e não pelo nome, e o que passa de 10 MB", async () => {
  expect(await prepareImage(file([1, 2, 3], 100, "falso.png"))).toEqual({
    error: expect.stringContaining("PNG, JPG ou WEBP"),
  });
  expect(await prepareImage(file(PNG, 10 * MB + 1))).toEqual({
    error: expect.stringContaining("10 MB"),
  });
});
