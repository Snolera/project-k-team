"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";

// O card aberto fica na URL: ?card=<id>, ou ?novo=<colunaId> enquanto ele não existe.
// Recarregar mantém o card aberto, e o Voltar do navegador fecha (HANDOFF 1).
// Usamos o history do navegador, e não router.push, porque o card já veio com o
// quadro: abrir não precisa esperar o servidor.
export function useOpenCard(columns) {
  const searchParams = useSearchParams();
  const cardId = searchParams.get("card");
  const newColumnId = searchParams.get("novo");
  const [createdId, setCreatedId] = useState(null);
  const openedHere = useRef(false);

  function push(query) {
    openedHere.current = true;
    setCreatedId(null);
    window.history.pushState(null, "", query);
  }

  // Card aberto por clique: fechar é voltar, para não acumular histórico. Aberto
  // direto pelo endereço: não há para onde voltar, então só limpamos a URL.
  function close() {
    if (openedHere.current) {
      openedHere.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }

  // O card novo passou a existir: a URL troca de ?novo para ?card sem criar outra
  // entrada no histórico, e a janela continua a mesma, com o cursor no lugar.
  function cardCreated(id) {
    if (cardId === id) return;
    setCreatedId(id);
    window.history.replaceState(null, "", `?card=${id}`);
  }

  return {
    opened: findOpened(columns, { cardId, newColumnId, createdId }),
    openCard: (id) => push(`?card=${id}`),
    openNewCard: (columnId) => push(`?novo=${columnId}`),
    cardCreated,
    close,
  };
}

function findOpened(columns, { cardId, newColumnId, createdId }) {
  if (cardId) {
    const column = columns.find(({ cards }) => cards.some((card) => card.id === cardId));
    const card = column?.cards.find((item) => item.id === cardId);
    const createdNow = cardId === createdId;
    if (!card && !createdNow) return { kind: "missing", missing: "card" };
    // A mesma key de quando era novo: trocar a key fecharia e abriria a janela.
    return { kind: "card", id: cardId, key: createdNow ? "novo" : cardId, card, column };
  }

  if (newColumnId) {
    const column = columns.find(({ id }) => id === newColumnId);
    if (!column) return { kind: "missing", missing: "column" };
    return { kind: "card", key: "novo", column };
  }

  return null;
}
