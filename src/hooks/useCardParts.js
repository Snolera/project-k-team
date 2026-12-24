"use client";

import { useEffect, useRef, useState } from "react";
import {
  copyChecklists,
  createChecklist,
  createItem,
  createItems,
  deleteChecklist,
  deleteItem,
  renameChecklist,
  restoreItem,
  setItemDone,
  updateItem,
} from "@/actions/checklists";
import { deleteAttachment } from "@/actions/attachments";
import { createComment, deleteComment, updateComment } from "@/actions/comments";
import { useToast } from "@/components/ui/Toast/Toast";
import { callAction } from "@/lib/actions";
import { patchById, putInOrder } from "@/lib/checklists";
import { createRetryId } from "@/lib/ids";
import { useImageUploads } from "./useImageUploads";

async function readRoute(url, signal) {
  const response = await fetch(url, { signal });
  // Sem sessão, o servidor manda para o login e o fetch segue sozinho: chega a página
  // de login com status 200. Sem esta checagem, pareceria uma resposta boa.
  if (response.redirected) return { status: "error", failure: "session" };
  if (response.status === 404) return { status: "error", failure: "notFound" };
  if (!response.ok) return { status: "error", failure: "generic" };
  return { status: "ready", ...(await response.json()) };
}

// Textos de comentário ainda não enviados, por card. Ficam na memória da página: fechar
// o card não perde o que foi digitado, mas recarregar perde.
// key: "novo", ou o id do comentário em edição.
function createDrafts() {
  const texts = new Map();
  return {
    of: (cardId) => ({
      has: (key) => texts.has(`${cardId} ${key}`),
      get: (key) => texts.get(`${cardId} ${key}`),
      set: (key, text) => texts.set(`${cardId} ${key}`, text),
      delete: (key) => texts.delete(`${cardId} ${key}`),
    }),
  };
}

// Checklists, imagens e comentários do card aberto (cardId; sem card, null). Vive no quadro, e não
// na janela do card: o "Desfazer" de um item e os rascunhos continuam valendo se o card
// for fechado e aberto de novo.
export function useCardParts({ boardId, cardId }) {
  const showToast = useToast();
  const [parts, setParts] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // Última marcação aceita pelo servidor e última tentativa, por item.
  const confirmed = useRef(new Map());
  const latest = useRef(new Map());
  const [allDrafts] = useState(createDrafts);
  const [commentRetryId] = useState(createRetryId);
  const drafts = allDrafts.of(cardId);

  useEffect(() => {
    if (!cardId) return undefined;
    const controller = new AbortController();
    readRoute(`/quadros/${boardId}/cards/${cardId}`, controller.signal)
      .catch(() => ({ status: "error", failure: "generic" }))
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
  function changePart(part, update, extra) {
    setParts((now) =>
      now?.cardId === cardId && now.status === "ready"
        ? { ...now, ...extra, [part]: update(now[part]) }
        : now,
    );
  }

  const change = (update, extra) => changePart("checklists", update, extra);
  const changeComments = (update) => changePart("comments", update);
  const changeImages = (update) => changePart("images", update);

  const imageUploads = useImageUploads({
    boardId,
    cardId,
    onSent: (image) =>
      changeImages((list) => [...list.filter((other) => other.id !== image.id), image]),
    onFailedAway: ({ name, error }) =>
      showToast({
        kind: "error",
        message: `A imagem "${name}" não foi enviada. ${error} Abra o card para ver.`,
      }),
  });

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

  // Cards de onde dá para copiar checklists. Lidos a cada vez que a janela abre.
  function readSources(signal) {
    return readRoute(`/quadros/${boardId}/cards/${cardId}/origens`, signal).catch(() => ({
      status: "error",
      failure: "generic",
    }));
  }

  // copies: [{ sourceId, checklistId }]. Entram todos ou nenhum.
  async function copyFrom(copies) {
    const result = await callAction(copyChecklists, { boardId, cardId, copies });
    if (result.ok) {
      const { checklists } = result;
      change((list) => checklists.reduce(putInOrder, list));
      showToast({
        kind: "success",
        message:
          checklists.length === 1
            ? "1 checklist copiado."
            : `${checklists.length} checklists copiados.`,
      });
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

  // items: [{ itemId, content, done }]. Entram todos ou nenhum.
  async function addItems(checklistId, items) {
    const result = await callAction(createItems, { boardId, checklistId, items });
    if (result.ok) {
      const added = items.map(({ itemId, content, done }, index) => ({
        id: itemId,
        content,
        position: result.position + index,
        done,
      }));
      changeItems(checklistId, (current) => added.reduce(putInOrder, current));
      showToast({
        kind: "success",
        message: items.length === 1 ? "1 item adicionado." : `${items.length} itens adicionados.`,
      });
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

  // O id fica aqui, e não no campo: vale também para quem fechou o card depois de uma
  // falha e mandou o rascunho de novo.
  async function addComment(body) {
    const id = commentRetryId.idFor(`${cardId} ${body}`);
    const result = await callAction(createComment, { boardId, cardId, commentId: id, body });
    if (!result.ok) return result;

    commentRetryId.reset();
    // O card pode ter sido fechado e reaberto no meio do envio, com outro texto no campo.
    if (drafts.get("novo")?.trim() === body) drafts.delete("novo");
    const comment = { id, body, createdAt: result.createdAt, edited: false };
    changeComments((list) => [comment, ...list.filter((other) => other.id !== id)]);
    return { ok: true, id };
  }

  async function editComment(commentId, body) {
    const result = await callAction(updateComment, { cardId, commentId, body });
    if (result.ok) {
      drafts.delete(commentId);
      changeComments((list) => patchById(list, commentId, { body, edited: true }));
    }
    return result;
  }

  // Sem volta: só some da tela depois da resposta.
  async function removeComment(commentId) {
    const result = await callAction(deleteComment, { cardId, commentId });
    if (result.ok) changeComments((list) => list.filter(({ id }) => id !== commentId));
    return result;
  }

  // Sem volta: só some da tela depois da resposta.
  async function removeImage(attachmentId) {
    const result = await callAction(deleteAttachment, { boardId, cardId, attachmentId });
    if (result.ok) changeImages((list) => list.filter(({ id }) => id !== attachmentId));
    return result;
  }

  // Os links das imagens vencem em 1 hora. Troca só os links, sem mexer no resto da tela.
  // Várias miniaturas vencem juntas: todas esperam a mesma leitura.
  const renewing = useRef(null);
  function renewImages() {
    renewing.current ??= readRoute(`/quadros/${boardId}/cards/${cardId}`)
      .catch(() => ({ status: "error" }))
      .then((result) => {
        renewing.current = null;
        if (result.status !== "ready") return false;
        const urls = new Map(result.images.map(({ id, url }) => [id, url]));
        changeImages((list) =>
          list.map((image) => ({ ...image, url: urls.get(image.id) ?? null })),
        );
        return true;
      });
    return renewing.current;
  }

  return {
    status: current?.status ?? "loading",
    // "session", "notFound" ou "generic": o texto fica em PartFailure.
    failure: current?.failure,
    checklists: current?.checklists ?? [],
    comments: current?.comments ?? [],
    images: current?.images ?? [],
    imageUploads,
    drafts,
    // Item que acabou de voltar: ele recebe o foco ao aparecer.
    restoredId: current?.restoredId ?? null,
    retry: current?.failure === "generic" ? () => setAttempt((count) => count + 1) : null,
    addChecklist,
    readSources,
    copyFrom,
    rename,
    removeChecklist,
    addItem,
    addItems,
    editItem,
    toggleItem,
    removeItem,
    addComment,
    editComment,
    removeComment,
    removeImage,
    renewImages,
  };
}
