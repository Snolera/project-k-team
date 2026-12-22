const DELAY = 500;

// Motor do salvamento automático, sem React: guarda o que já está salvo e o que
// está na tela, e envia só a diferença. Garante três coisas:
// 1. espera 500ms sem digitar antes de enviar;
// 2. um envio por vez, então um card novo nunca é criado duas vezes e uma resposta
//    atrasada nunca passa por cima de um texto mais novo;
// 3. se falhar, a diferença continua existindo e vai no próximo envio.
//
// getChanges(saved, draft): objeto só com os campos válidos que mudaram.
// save(changes): devolve { ok: true, saved? } ou { error, canRetry }. `saved` diz o que
// foi gravado de fato, quando foi menos do que o pedido.
export function createAutosave({ initial, getChanges, save, onStatus }) {
  let saved = initial;
  let draft = initial;
  let savedAt = null;
  let timer = null;
  let running = null;

  const hasChanges = () => Object.keys(getChanges(saved, draft)).length > 0;

  function settle() {
    onStatus(savedAt ? { kind: "saved", at: savedAt } : { kind: "idle" });
  }

  async function run() {
    while (hasChanges()) {
      onStatus({ kind: "saving" });
      const changes = getChanges(saved, draft);
      const result = await save(changes);

      if (!result.ok) {
        onStatus({ kind: "error", message: result.error, canRetry: Boolean(result.canRetry) });
        return result;
      }
      saved = { ...saved, ...(result.saved ?? changes) };
      savedAt = new Date();
      // A pessoa ainda está digitando: o próximo envio é do temporizador.
      if (timer) return { ok: true };
    }
    settle();
    return { ok: true };
  }

  // Envia agora o que falta. Se já há um envio em andamento, ele mesmo leva o resto.
  function flush() {
    clearTimeout(timer);
    timer = null;
    running ??= run().finally(() => {
      running = null;
    });
    return running;
  }

  function change(patch) {
    draft = { ...draft, ...patch };
    clearTimeout(timer);
    timer = setTimeout(flush, DELAY);
    // "Salvando…" já na primeira letra: até o envio terminar, o texto não está salvo.
    if (hasChanges()) onStatus({ kind: "saving" });
    else if (!running) settle();
  }

  return { change, flush, hasChanges };
}
