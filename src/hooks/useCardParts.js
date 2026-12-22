"use client";

import { useEffect, useRef, useState } from "react";
import {
  createChecklist,
  createItem,
  deleteChecklist,
  deleteItem,
  renameChecklist,
  restoreItem,
  setItemDone,
  updateItem,
} from "@/actions/checklists";
import { useToast } from "@/components/ui/Toast/Toast";
import { callAction } from "@/lib/actions";
import { patchById, putInOrder } from "@/lib/checklists";

const LOAD_ERRORS = {
  session: { message: "Sua sessão expirou. Entre de novo para ver os checklists." },
  notFound: { message: "Card não encontrado. Ele pode ter sido arquivado ou apagado." },
  generic: {
    message: "Não foi possível carregar os checklists. Confira sua conexão e tente de novo.",
    canRetry: true,
  },
};

async function readParts(boardId, cardId, signal) {
  const response = await fetch(`/quadros/${boardId}/cards/${cardId}`, { signal });
  // Sem sessão, o servidor manda para o login e o fetch segue sozinho: chega a página
  // de login com status 200. Sem esta checagem, pareceria uma resposta boa.
  if (response.redirected) return { status: "error", ...LOAD_ERRORS.session };
  if (response.status === 404) return { status: "error", ...LOAD_ERRORS.notFound };
  if (!response.ok) return { status: "error", ...LOAD_ERRORS.generic };
  return { status: "ready", ...(await response.json()) };
}

// Checklists do card aberto (cardId; sem card, null). Vive no quadro, e não na janela do
// card: o "Desfazer" de um item continua valendo se o card for fechado e aberto de novo.
export function useCardParts({ boardId, cardId }) {
  const showToast = useToast();
  const [parts, setParts] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // Última marcação aceita pelo servidor e última tentativa, por item.
  const confirmed = useRef(new Map());
  const latest = useRef(new Map());

  useEffect(() => {
    if (!cardId) return undefined;
    const controller = new AbortController();
    readParts(boardId, cardId, controller.signal)
      .catch(() => ({ status: "error", ...LOAD_ERRORS.generic }))
      .then((result) => {
        if (controller.signal.aborted) return;
        confirmed.current.clear();
        setParts({ cardId, ...result });
      });
    return () => {
      controller.abort();
      setParts(null);
    };
  }, [boardId, cardId, attempt]);

  const current = parts?.cardId === cardId ? parts : null;

  // A resposta pode chegar com outro card aberto: só mexe no card a que ela pertence.
  function change(update, extra) {
    setParts((now) =>
      now?.cardId === cardId && now.status === "ready"
        ? { ...now, ...extra, checklists: update(now.checklists) }
        : now,
    );
  }

  function changeItems(checklistId, update, extra) {
    change(
      (checklists) =>
        checklists.map((checklist) =>
          checklist.id === checklistId
            ? { ...checklist, items: update(checklist.items) }
            : checklist,
        ),
      extra,
    );
  }

  function showError(text, result, retry) {
    showToast({
      kind: "error",
      message: `${text} ${result.error}`,
      action: result.canRetry ? { label: "Tentar de novo", onClick: retry } : undefined,
    });
  }

  async function addChecklist(checklistId, title) {
    const result = await callAction(createChecklist, { boardId, cardId, checklistId, title });
    if (result.ok) {
      const { position } = result;
      change((list) => putInOrder(list, { id: checklistId, title, position, items: [] }));
    }
    return result;
  }

  async function rename(checklistId, title) {
    const result = await callAction(renameChecklist, { boardId, checklistId, title });
    if (result.ok) change((list) => patchById(list, checklistId, { title }));
    return result;
  }

  // Sem volta: só some da tela depois da resposta.
  async function removeChecklist(checklistId) {
    const result = await callAction(deleteChecklist, { boardId, checklistId });
    if (result.ok) change((list) => list.filter(({ id }) => id !== checklistId));
    return result;
  }

  async function addItem(checklistId, itemId, content) {
    const result = await callAction(createItem, { boardId, checklistId, itemId, content });
    if (result.ok) {
      const { position } = result;
      changeItems(checklistId, (items) =>
        putInOrder(items, { id: itemId, content, position, done: false }),
      );
    }
    return result;
  }

  async function editItem(checklistId, itemId, content) {
    const result = await callAction(updateItem, { boardId, checklistId, itemId, content });
    if (result.ok) changeItems(checklistId, (items) => patchById(items, itemId, { content }));
    return result;
  }

  async function toggleItem(checklistId, item, done) {
    const mine = {};
    latest.current.set(item.id, mine);
    if (!confirmed.current.has(item.id)) confirmed.current.set(item.id, item.done);
    const mark = (value) =>
      changeItems(checklistId, (items) => patchById(items, item.id, { done: value }));
    mark(done);

    const result = await callAction(setItemDone, { boardId, checklistId, itemId: item.id, done });
    if (result.ok) confirmed.current.set(item.id, done);
    // A pessoa já clicou de novo: quem manda na tela é o clique mais novo.
    if (latest.current.get(item.id) !== mine || result.ok) return;

    // Volta ao que está no banco, e não ao contrário do clique: um clique anterior
    // também pode ter falhado.
    mark(confirmed.current.get(item.id));
    showError(`O item "${item.content}" não foi ${done ? "marcado" : "desmarcado"}.`, result, () =>
      toggleItem(checklistId, item, done),
    );
  }

  async function removeItem(checklistId, item) {
    changeItems(checklistId, (items) => items.filter(({ id }) => id !== item.id));

    const result = await callAction(deleteItem, { boardId, checklistId, itemId: item.id });
    if (!result.ok) {
      changeItems(checklistId, (items) => putInOrder(items, item));
      showError(`O item "${item.content}" não foi excluído.`, result, () =>
        removeItem(checklistId, item),
      );
      return;
    }
    showToast({
      kind: "success",
      message: `Item "${item.content}" excluído.`,
      action: { label: "Desfazer", onClick: () => undoRemove(checklistId, item) },
    });
  }

  async function undoRemove(checklistId, item) {
    const { id: itemId, content, position, done } = item;
    const input = { boardId, checklistId, itemId, content, position, done };
    const result = await callAction(restoreItem, input);
    if (!result.ok) {
      showError(`O item "${content}" não voltou.`, result, () => undoRemove(checklistId, item));
      return;
    }
    confirmed.current.set(itemId, done);
    changeItems(checklistId, (items) => putInOrder(items, item), { restoredId: itemId });
  }

  return {
    status: current?.status ?? "loading",
    message: current?.message,
    checklists: current?.checklists ?? [],
    // Item que acabou de voltar: ele recebe o foco ao aparecer.
    restoredId: current?.restoredId ?? null,
    retry: current?.canRetry ? () => setAttempt((count) => count + 1) : null,
    addChecklist,
    rename,
    removeChecklist,
    addItem,
    editItem,
    toggleItem,
    removeItem,
  };
}
