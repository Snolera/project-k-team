import { afterEach, expect, it, vi } from "vitest";
import { createId, createRetryId } from "./ids";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

afterEach(() => vi.unstubAllGlobals());

it("cria uuid v4 também onde randomUUID não existe (página http)", () => {
  const { getRandomValues } = crypto;
  vi.stubGlobal("crypto", { getRandomValues: getRandomValues.bind(crypto) });

  const ids = Array.from({ length: 50 }, createId);
  ids.forEach((id) => expect(id).toMatch(UUID));
  expect(new Set(ids).size).toBe(50);
});

it("repete o id para o mesmo texto até o envio dar certo", () => {
  const retry = createRetryId();
  const first = retry.idFor("A");

  expect(retry.idFor("A")).toBe(first);
  expect(retry.idFor("B")).not.toBe(first);
  const second = retry.idFor("B");
  retry.reset();
  expect(retry.idFor("B")).not.toBe(second);
});
