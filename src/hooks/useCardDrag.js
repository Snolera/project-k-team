"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { KeyboardSensor, MouseSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { isGallery } from "@/lib/boardGallery";
import { isSamePlace, positionAt, stepTarget } from "@/lib/dropTarget";
import { findCard } from "@/lib/pendingCards";

const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

// Enter fica livre para abrir o card; Espaço pega e solta.
const KEYBOARD_CODES = { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter", "Tab"] };

const INSTRUCTIONS =
  "Enter abre o card. Para mover, aperte Espaço, escolha o lugar com as setas e aperte Espaço de novo para soltar. Esc cancela.";

// Os avisos em português saem da nossa região (`message`), que também acompanha as setas.
// Sem isto, o dnd-kit falaria em inglês por cima.
const silent = () => undefined;
const ACCESSIBILITY = {
  screenReaderInstructions: { draggable: INSTRUCTIONS },
  announcements: {
    onDragStart: silent,
    onDragOver: silent,
    onDragEnd: silent,
    onDragCancel: silent,
  },
};

// Coluna mais próxima na horizontal. Assim o card pode ser solto em qualquer altura, até
// abaixo de uma coluna curta.
function nearestColumn({ collisionRect, droppableContainers }) {
  const center = collisionRect.left + collisionRect.width / 2;
  const [nearest] = droppableContainers
    .map(({ id, node }) => ({ id, rect: node.current?.getBoundingClientRect() }))
    .filter(({ rect }) => rect)
    .map(({ id, rect }) => ({ id, distance: Math.abs(rect.left + rect.width / 2 - center) }))
    .toSorted((a, b) => a.distance - b.distance);
  return nearest ? [{ id: nearest.id }] : [];
}

// Na galeria, o dedo só desliza as colunas e rola os cards: mover é pelo "Mover para".
const [touchStart] = TouchSensor.activators;
class WideScreenTouchSensor extends TouchSensor {
  static activators = [
    {
      eventName: touchStart.eventName,
      handler: (...args) => !isGallery() && touchStart.handler(...args),
    },
  ];
}

export function useCardDrag({ columns, onMove }) {
  // { card, target, withKeyboard }
  const [drag, setDrag] = useState(null);
  const [lastMessage, setLastMessage] = useState("");
  // Onde o card arrastado está na tela: { cardId, columnId, center }
  const pointed = useRef(null);

  const sensors = useSensors(
    // Clique com a mão tremendo não vira arrasto, e rolar a tela com o dedo também não.
    // MouseSensor em vez de PointerSensor: este também atende o toque e passaria na frente
    // dos 200ms do TouchSensor.
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(WideScreenTouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
    useSensor(KeyboardSensor, { keyboardCodes: KEYBOARD_CODES, coordinateGetter: moveWithArrows }),
  );

  function setTarget(update) {
    setDrag((current) => {
      if (!current) return current;
      const target = update(current);
      const same =
        target.columnId === current.target.columnId && target.position === current.target.position;
      return same ? current : { ...current, target };
    });
  }

  // No teclado, o card não flutua: as setas mudam direto o lugar marcado com "Soltar aqui".
  function moveWithArrows(event) {
    if (!ARROWS.includes(event.code)) return undefined;
    event.preventDefault();
    setTarget(({ card, target }) => stepTarget(columns, card.id, target, event.code));
    return undefined;
  }

  function start({ active, activatorEvent }) {
    const found = findCard(columns, active.id);
    if (!found) return;
    pointed.current = null;
    setDrag({
      card: found.card,
      target: { columnId: found.column.id, position: found.index },
      withKeyboard: activatorEvent.type === "keydown",
    });
  }

  function follow({ active, over }) {
    const rect = active.rect.current.translated;
    if (!over || !rect) return;
    pointed.current = { cardId: active.id, columnId: over.id, center: rect.top + rect.height / 2 };
    updateTarget();
  }

  // Mede os cards na hora, e não as medidas guardadas pelo dnd-kit: o "Soltar aqui"
  // empurra os cards de baixo, e com medidas velhas o destino ficaria oscilando.
  function updateTarget() {
    if (!pointed.current) return;
    const { cardId, columnId, center } = pointed.current;
    const cards = document.querySelectorAll(`[data-column-id="${columnId}"] [data-card-id]`);
    const middles = [...cards]
      .filter((element) => element.dataset.cardId !== cardId)
      .map((element) => {
        const { top, height } = element.getBoundingClientRect();
        return top + height / 2;
      });
    const position = positionAt(middles, center);
    setTarget((current) => (current.withKeyboard ? current.target : { columnId, position }));
  }

  // Por quê: perto da borda, a coluna rola sozinha com o ponteiro parado. O dnd-kit não
  // avisa que o card mudou de lugar, e ele cairia na posição de antes da rolagem.
  const dragging = drag !== null;
  const onScroll = useEffectEvent(updateTarget);
  useEffect(() => {
    if (!dragging) return undefined;
    const listener = () => onScroll();
    // capture: o evento scroll de um elemento não sobe até o documento.
    document.addEventListener("scroll", listener, { capture: true, passive: true });
    return () => document.removeEventListener("scroll", listener, { capture: true });
  }, [dragging]);

  function end() {
    setDrag(null);
    if (!drag) return;
    const { card, target } = drag;
    if (isSamePlace(columns, card.id, target)) {
      setLastMessage(`Card ${card.title} solto no mesmo lugar.`);
      return;
    }
    // Quem avisa que moveu, ou que falhou, é o aviso da action.
    setLastMessage("");
    onMove(card, target);
  }

  function cancel() {
    setDrag(null);
    setLastMessage("Movimento cancelado. O card voltou ao lugar.");
  }

  return {
    drag: drag && { ...drag, moved: !isSamePlace(columns, drag.card.id, drag.target) },
    message: drag ? placeMessage(columns, drag) : lastMessage,
    contextProps: {
      sensors,
      accessibility: ACCESSIBILITY,
      collisionDetection: nearestColumn,
      onDragStart: start,
      onDragMove: follow,
      onDragOver: follow,
      onDragEnd: end,
      onDragCancel: cancel,
    },
  };
}

function placeMessage(columns, { card, target }) {
  const column = columns.find(({ id }) => id === target.columnId);
  if (!column) return "";
  const total = column.cards.filter(({ id }) => id !== card.id).length + 1;
  return `Card ${card.title}: posição ${target.position + 1} de ${total} em ${column.name}.`;
}
