import { vi } from "vitest";

// Resposta da rota que lê as partes do card (/quadros/<id>/cards/<id>).
export function mockCardParts(
  checklists = [],
  { comments = [], images = [], ok = true, status = 200, redirected = false } = {},
) {
  const fetchMock = vi.fn(async () => ({
    ok,
    status,
    redirected,
    json: async () => structuredClone({ checklists, comments, images }),
  }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
