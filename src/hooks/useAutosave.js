"use client";

import { useEffect, useState } from "react";
import { createAutosave } from "@/lib/autosave";

// Liga o motor de lib/autosave.js à tela. `initial`, `getChanges` e `save` valem os da
// primeira renderização: para outro item, remonte o componente com outra `key`.
// status: { kind: "idle" | "saving" | "saved" | "error", at?, message?, canRetry? }
export function useAutosave({ initial, getChanges, save }) {
  const [draft, setDraft] = useState(initial);
  const [status, setStatus] = useState({ kind: "idle" });
  const [autosave] = useState(() =>
    createAutosave({ initial, getChanges, save, onStatus: setStatus }),
  );

  // Fechar a aba no meio do envio perderia o texto: o navegador pergunta antes.
  const unsaved = status.kind === "saving" || status.kind === "error";
  useEffect(() => {
    if (!unsaved) return undefined;
    const warn = (event) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  function change(patch) {
    setDraft((current) => ({ ...current, ...patch }));
    autosave.change(patch);
  }

  return { draft, status, change, flush: autosave.flush, hasChanges: autosave.hasChanges };
}
