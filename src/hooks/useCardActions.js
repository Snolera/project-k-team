"use client";

import { useMemo, useRef, useState } from "react";
import { archiveCard, moveCard, restoreCard, setCardCompleted } from "@/actions/cards";
import { useToast } from "@/components/ui/Toast/Toast";
import { callAction } from "@/lib/actions";
import {
  addChange,
  applyChanges,
  dropConfirmed,
  findCard,
  removeChange,
} from "@/lib/pendingCards";

const isCardOpen = (cardId) =>
  new URLSearchParams(window.location.search).get("card") === cardId;

// Mover, concluir e arquivar: a tela muda na hora e volta sozinha se o servidor recusar.
// onLostFocus(cardId, columnId): o card trocou de lugar na página e pode ter perdido o foco.
//
// Por quê não useOptimistic: ele só funciona dentro de uma transição, e abrir ou fechar um
// card (que muda a URL) também é uma. As duas se juntariam, e a janela só fecharia quando
// o servidor respondesse.
export function useCardActions({ boardId, columns: serverColumns, onLostFocus }) {
  const showToast = useToast();
  const [pending, setPending] = useState({ base: serverColumns, changes: [] });
  const [failure, setFailure] = useState(null);
  const latest = useRef(new Map());

  if (pending.base !== serverColumns) {
    setPending({
      base: serverColumns,
      changes: dropConfirmed(serverColumns, pending.changes),
    });
  }

  const columns = useMemo(
    () => applyChanges(serverColumns, pending.changes),
    [serverColumns, pending.changes],
  );

  const setChanges = (update) =>
    setPending((current) => ({ ...current, changes: update(current.changes) }));

  async function run({ change, action, input, failedText, onSuccess, onFailure }) {
    const { type, cardId } = change;
    const key = `${type}:${cardId}`;
    const attempt = {};
    latest.current.set(key, attempt);
    setFailure(null);
    setChanges((changes) => addChange(changes, change));

    const result = await callAction(action, { boardId, cardId, ...input });
    // A pessoa já repetiu a ação neste card: quem manda na tela é a mais nova.
    if (latest.current.get(key) !== attempt) return;

    if (result.ok) {
      setChanges((changes) =>
        changes.map((item) => (item === change ? { ...item, settled: true } : item)),
      );
      onSuccess?.();
      return;
    }

    const message = `${failedText} ${result.error}`;
    const retry = result.canRetry
      ? () => run({ change, action, input, failedText, onSuccess, onFailure })
      : null;
    setChanges((changes) => removeChange(changes, change));
    setFailure({ type, cardId, message, retry });
    onFailure?.();
    // Com o card aberto, o erro aparece dentro dele: o aviso ficaria atrás da janela.
    if (!isCardOpen(cardId)) showError(message, retry);
  }

  function showError(message, retry) {
    showToast({
      kind: "error",
      message,
      action: retry ? { label: "Tentar de novo", onClick: retry } : undefined,
    });
  }

  // Sem position, vai para o fim da coluna.
  function move(card, { columnId, position }) {
    const from = findCard(columns, card.id);
    const target = columns.find((column) => column.id === columnId);
    if (!from || !target) return;

    onLostFocus(card.id, from.column.id);
    run({
      change: { type: "move", cardId: card.id, columnId, position },
      action: moveCard,
      input: position === undefined ? { columnId } : { columnId, position },
      failedText: `O card "${card.title}" não foi movido.`,
      onSuccess: () => {
        if (isCardOpen(card.id)) return;
        const place =
          from.column.id === columnId
            ? `a posição ${position + 1} de ${target.cards.length}`
            : target.name;
        showToast({ kind: "success", message: `Card "${card.title}" movido para ${place}.` });
      },
      onFailure: () => onLostFocus(card.id, from.column.id),
    });
  }

  function setCompleted(card, completed) {
    run({
      // A data daqui vale só até chegar a do servidor, que é a gravada.
      change: {
        type: "complete",
        cardId: card.id,
        completedAt: completed ? new Date().toISOString() : null,
      },
      action: setCardCompleted,
      input: { completed },
      failedText: completed
        ? `O card "${card.title}" não foi concluído.`
        : `O card "${card.title}" continua concluído.`,
    });
  }

  function archive(card) {
    run({
      change: { type: "archive", cardId: card.id },
      action: archiveCard,
      failedText: `O card "${card.title}" não foi arquivado.`,
      onSuccess: () =>
        showToast({
          kind: "success",
          message: `Card "${card.title}" arquivado.`,
          action: { label: "Desfazer", onClick: () => restore(card) },
        }),
    });
  }

  async function restore(card) {
    const result = await callAction(restoreCard, { boardId, cardId: card.id });
    if (!result.ok) {
      showError(
        `O card "${card.title}" não foi restaurado. ${result.error}`,
        result.canRetry ? () => restore(card) : null,
      );
      return;
    }
    onLostFocus(card.id);
    setChanges((changes) => removeChange(changes, { type: "archive", cardId: card.id }));
    showToast({ kind: "success", message: `Card "${card.title}" restaurado.` });
  }

  return { columns, failure, move, setCompleted, archive };
}
