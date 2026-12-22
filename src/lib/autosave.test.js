// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createAutosave } from "./autosave";
import { cardChanges } from "./cards";

const EMPTY = { title: "", description: "", priority: "media", dueDate: "" };
const SAVED = { ...EMPTY, title: "Pix" };

let save;
let onStatus;

const start = (initial = SAVED) =>
  createAutosave({ initial, getChanges: cardChanges, save, onStatus });
const lastStatus = () => onStatus.mock.lastCall?.[0];

// Resposta do servidor controlada pelo teste.
function deferred() {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 22, 14, 32));
  save = vi.fn().mockResolvedValue({ ok: true });
  onStatus = vi.fn();
});

afterEach(() => vi.useRealTimers());

it("espera 500ms sem digitar e envia uma vez só, com o texto final", async () => {
  const autosave = start();
  autosave.change({ title: "Pix e" });
  await vi.advanceTimersByTimeAsync(400);
  autosave.change({ title: "Pix e boleto" });
  await vi.advanceTimersByTimeAsync(499);
  expect(save).not.toHaveBeenCalled();

  await vi.advanceTimersByTimeAsync(1);

  expect(save.mock.calls).toEqual([[{ title: "Pix e boleto" }]]);
  expect(lastStatus()).toEqual({ kind: "saved", at: new Date(2026, 11, 22, 14, 32, 0, 900) });
});

it("não envia nada quando o texto volta ao que já estava salvo", async () => {
  const autosave = start();
  autosave.change({ title: "Pix!" });
  autosave.change({ title: "Pix" });
  await vi.runAllTimersAsync();

  expect(save).not.toHaveBeenCalled();
  expect(lastStatus()).toEqual({ kind: "idle" });
});

it("título vazio não é enviado, mas os outros campos sim", async () => {
  const autosave = start();
  autosave.change({ title: "  ", description: "Texto" });
  await vi.runAllTimersAsync();

  expect(save.mock.calls).toEqual([[{ description: "Texto" }]]);
});

it("nunca faz dois envios ao mesmo tempo: o que mudou durante o envio vai depois", async () => {
  const first = deferred();
  save.mockReturnValueOnce(first.promise);
  const autosave = start(EMPTY);

  autosave.change({ title: "Pi" });
  await vi.advanceTimersByTimeAsync(500);
  autosave.change({ title: "Pix" });
  await vi.advanceTimersByTimeAsync(2000);
  expect(save).toHaveBeenCalledTimes(1);

  first.resolve({ ok: true });
  await vi.runAllTimersAsync();
  expect(save.mock.calls).toEqual([[{ title: "Pi" }], [{ title: "Pix" }]]);
  expect(lastStatus().kind).toBe("saved");
});

it("card novo: sem título não envia nada; depois de criado, envia o resto", async () => {
  save.mockResolvedValueOnce({ ok: true, saved: { title: "Pix" } });
  const autosave = start(EMPTY);

  autosave.change({ priority: "alta", description: "Texto" });
  await vi.runAllTimersAsync();
  expect(save).not.toHaveBeenCalled();
  expect(lastStatus()).toEqual({ kind: "idle" });

  autosave.change({ title: "Pix" });
  await vi.runAllTimersAsync();
  expect(save.mock.calls).toEqual([
    [{ title: "Pix", description: "Texto", priority: "alta" }],
    [{ description: "Texto", priority: "alta" }],
  ]);
});

it("se falhar, mantém a mudança e a envia de novo em flush()", async () => {
  save.mockResolvedValueOnce({ error: "Sem conexão", canRetry: true });
  const autosave = start();
  autosave.change({ title: "Boleto" });
  await vi.runAllTimersAsync();
  expect(lastStatus()).toEqual({ kind: "error", message: "Sem conexão", canRetry: true });

  expect(await autosave.flush()).toEqual({ ok: true });
  expect(save.mock.calls).toEqual([[{ title: "Boleto" }], [{ title: "Boleto" }]]);
  expect(lastStatus().kind).toBe("saved");
});

it("flush() não espera os 500ms e só termina quando tudo foi enviado", async () => {
  const first = deferred();
  save.mockReturnValueOnce(first.promise);
  const autosave = start();
  autosave.change({ title: "A" });
  autosave.flush();
  autosave.change({ title: "AB" });
  const done = autosave.flush();
  expect(save).toHaveBeenCalledTimes(1);

  first.resolve({ ok: true });
  expect(await done).toEqual({ ok: true });
  expect(save).toHaveBeenLastCalledWith({ title: "AB" });
});
