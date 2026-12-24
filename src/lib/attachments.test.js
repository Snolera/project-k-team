import { expect, it } from "vitest";
import { detectImageType, imagePath } from "./attachments";

const bytes = (...parts) =>
  Uint8Array.from(parts.flatMap((part) => (typeof part === "string" ? [...Buffer.from(part)] : part)));

it.each([
  ["PNG", bytes([0x89], "PNG\r\n", [0x1a], "\n", [0, 0, 0, 0]), "image/png"],
  ["JPG", bytes([0xff, 0xd8, 0xff, 0xe0]), "image/jpeg"],
  ["WEBP", bytes("RIFF", [1, 2, 3, 4], "WEBP"), "image/webp"],
  ["áudio WAV, que também começa com RIFF", bytes("RIFF", [1, 2, 3, 4], "WAVE"), null],
  ["SVG", bytes("<svg xmlns="), null],
  ["GIF", bytes("GIF89a"), null],
  ["arquivo vazio", bytes(), null],
])("reconhece pelo conteúdo: %s", (_name, content, expected) => {
  expect(detectImageType(content)).toBe(expected);
});

it("monta o caminho dentro da pasta da pessoa e do card", () => {
  const ids = { userId: "u", cardId: "c", attachmentId: "a" };
  expect(imagePath({ ...ids, mimeType: "image/jpeg" })).toBe("u/c/a.jpg");
});
