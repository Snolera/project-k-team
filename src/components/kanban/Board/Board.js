"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { DndContext, DragOverlay } from "@dnd-kit/core";
import { useReducedMotion } from "motion/react";
import Link from "next/link";
import ContextTag from "@/components/quadros/ContextTag/ContextTag";
import CardModal from "@/components/card/CardModal/CardModal";
import CardNotFound from "@/components/card/CardNotFound/CardNotFound";
import EmptyState from "@/components/ui/EmptyState/EmptyState";
import iconButtonStyles from "@/components/ui/IconButton/IconButton.module.css";
import { BackIcon } from "@/components/ui/icons";
import { ToastProvider } from "@/components/ui/Toast/Toast";
import { useCardActions } from "@/hooks/useCardActions";
import { useCardParts } from "@/hooks/useCardParts";
import { useCardDrag } from "@/hooks/useCardDrag";
import { useOpenCard } from "@/hooks/useOpenCard";
import { isGallery } from "@/lib/boardGallery";
import AddColumnButton from "../AddColumnButton/AddColumnButton";
import Column from "../Column/Column";
import TaskCard from "../TaskCard/TaskCard";
import styles from "./Board.module.css";

// O card desliza até o lugar ao ser solto (HANDOFF 7).
const DROP_ANIMATION = { duration: 250, easing: "cubic-bezier(0.2, 0, 0, 1)" };

// Foca o primeiro que aceitar.
// Por quê não a rolagem do próprio focus(): ela mostraria só o botão, e o encaixe da galeria
// poderia voltar para a coluna anterior. Mostrando o card inteiro, ela para na coluna certa.
function focusFirst(...elements) {
  const gallery = isGallery();
  elements.some((element) => {
    element?.focus({ preventScroll: gallery });
    if (!element || document.activeElement !== element) return false;
    if (gallery) {
      element
        .closest("[data-card-id], [data-column-id]")
        ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    return true;
  });
}

export default function Board({ board }) {
  return (
    <ToastProvider raised>
      <BoardScreen board={board} />
    </ToastProvider>
  );
}

// Tela do quadro. As colunas e os cards vêm sempre do servidor, com as mudanças ainda a
// caminho por cima (useCardActions). O card aberto fica na URL.
function BoardScreen({ board }) {
  const lostFocus = useRef(null);
  const { columns, failure, move, setCompleted, archive } = useCardActions({
    boardId: board.id,
    columns: board.columns,
    onLostFocus: (cardId, columnId) => {
      lostFocus.current = { cardId, columnId };
    },
  });
  const { drag, message, contextProps } = useCardDrag({ columns, onMove: move });
  const reducedMotion = useReducedMotion();
  const { opened, openCard, openNewCard, cardCreated, close } = useOpenCard(columns);
  const parts = useCardParts({ boardId: board.id, cardId: opened?.id ?? null });
  const [createdId, setCreatedId] = useState(null);
  const titleRef = useRef(null);
  const boardRef = useRef(null);
  const deletedId = useRef(null);
  const createdCardId = useRef(null);
  const archiveOnClose = useRef(null);

  const inBoard = (selector) => boardRef.current?.querySelector(selector);
  const columnTitle = (id) => inBoard(`[data-column-id="${id}"] h2`);

  // Recarregar com um card aberto mostra, na galeria, a coluna dele.
  const showOpenedColumn = useEffectEvent(() => {
    if (!opened?.column || !isGallery()) return;
    inBoard(`[data-column-id="${opened.column.id}"]`)?.scrollIntoView({
      behavior: "instant",
      block: "nearest",
      inline: "nearest",
    });
  });
  useEffect(() => showOpenedColumn(), []);

  // Coluna nova entra no fim, muitas vezes fora da parte visível. Rolamos até ela
  // quando ela chega do servidor.
  const createdArrived = columns.some((column) => column.id === createdId);
  useEffect(() => {
    if (!createdArrived) return;
    boardRef.current
      .querySelector(`[data-column-id="${createdId}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [createdArrived, createdId]);

  // Por quê: a coluna excluída leva embora o botão que tinha o foco, e quem usa
  // teclado voltaria ao começo da página. Só agimos quando ela já saiu da tela:
  // antes disso, o menu ainda está fechando e pegaria o foco de volta.
  useEffect(() => {
    if (!deletedId.current || columns.some((column) => column.id === deletedId.current)) return;
    deletedId.current = null;
    titleRef.current?.focus();
  }, [columns]);

  // Por quê: ao trocar de coluna, o card é recriado na página e o botão que tinha o foco
  // some. Devolvemos ao card no lugar novo, mas só se ninguém pegou o foco nesse meio-tempo.
  // Na galeria, isso também a faz deslizar até a coluna para onde o card foi.
  useEffect(() => {
    if (!lostFocus.current) return;
    const { cardId, columnId } = lostFocus.current;
    const button = inBoard(`[data-card-id="${cardId}"] [data-card-menu] button`);
    // Card restaurado ainda não chegou do servidor: tenta de novo quando chegar.
    if (!button) return;
    lostFocus.current = null;
    // Com um card aberto, o foco é da janela.
    if (!opened && document.activeElement === document.body) {
      focusFirst(button, columnTitle(columnId));
    }
  });

  // Devolve o foco ao card fechado. Card novo que não chegou a existir devolve ao
  // "Adicionar card" da coluna; sem nenhum dos dois, vai para o nome do quadro.
  function focusAfterClose(event, { cardId, columnId }) {
    event.preventDefault();

    // Arquivar espera a janela fechar: se o card sumisse com ela aberta, a tela diria
    // "Card não encontrado" por um instante.
    if (archiveOnClose.current) {
      const card = archiveOnClose.current;
      archiveOnClose.current = null;
      archive(card);
      focusFirst(columnTitle(columnId), titleRef.current);
      return;
    }

    const id = cardId ?? createdCardId.current;
    focusFirst(
      inBoard(`[data-card-id="${id}"] button`),
      inBoard(`[data-column-id="${columnId}"] [data-add-card]`),
      titleRef.current,
    );
  }

  return (
    <>
      <main className={styles.screen}>
        <header className={styles.head}>
          <Link
            href="/quadros"
            aria-label="Voltar para os quadros"
            className={iconButtonStyles.button}
          >
            <BackIcon />
          </Link>
          <div className={styles.heading}>
            {/* tabIndex -1: recebe o foco quando a coluna com o foco é excluída. */}
            <h1 ref={titleRef} tabIndex={-1} className={styles.name}>
              {board.name}
            </h1>
            <ContextTag context={board.context} />
          </div>
          {columns.length > 0 && (
            <AddColumnButton compact boardId={board.id} onCreated={setCreatedId} />
          )}
        </header>

        {columns.length === 0 ? (
          <div className={styles.empty}>
            <EmptyState
              title="Nenhuma coluna ainda"
              text="As colunas mostram em que etapa cada card está. Adicione a primeira."
              action={<AddColumnButton boardId={board.id} onCreated={setCreatedId} />}
            />
          </div>
        ) : (
          <div ref={boardRef} className={styles.content}>
            {/* id fixo: sem ele, o servidor e o navegador gerariam números diferentes. */}
            <DndContext id={`quadro-${board.id}`} {...contextProps}>
              {/* tabIndex 0: quem usa teclado rola as colunas com as setas. */}
              <div
                className={styles.columns}
                role="region"
                aria-label="Colunas do quadro, deslize para o lado"
                tabIndex={0}
                data-dragging={drag ? true : undefined}
              >
                {columns.map((column, index) => (
                  <Column
                    key={column.id}
                    boardId={board.id}
                    column={column}
                    index={index}
                    columns={columns}
                    returnedId={failure?.type === "move" ? failure.cardId : null}
                    drag={drag}
                    onMoveCard={move}
                    onOpenCard={openCard}
                    onAddCard={() => {
                      createdCardId.current = null;
                      openNewCard(column.id);
                    }}
                    onDeleted={() => {
                      deletedId.current = column.id;
                    }}
                  />
                ))}
              </div>
              <DragOverlay dropAnimation={reducedMotion ? null : DROP_ANIMATION}>
                {drag && !drag.withKeyboard && (
                  // Só imagem: o card de verdade continua na coluna.
                  <div inert>
                    <TaskCard card={drag.card} look="dragging" />
                  </div>
                )}
              </DragOverlay>
            </DndContext>
            <p aria-live="assertive" className="visually-hidden">
              {message}
            </p>
          </div>
        )}
      </main>

      {opened?.kind === "card" && (
        <CardModal
          key={opened.key}
          boardId={board.id}
          columnId={opened.column?.id}
          card={opened.card}
          parts={parts}
          failure={failure?.cardId === opened.card?.id ? failure : null}
          onComplete={setCompleted}
          onArchive={(card) => {
            archiveOnClose.current = card;
            close();
          }}
          onCreated={(cardId) => {
            createdCardId.current = cardId;
            cardCreated(cardId);
          }}
          onClose={close}
          onCloseAutoFocus={(event) =>
            focusAfterClose(event, { cardId: opened.card?.id, columnId: opened.column?.id })
          }
        />
      )}
      {opened?.kind === "missing" && (
        <CardNotFound
          kind={opened.missing}
          onClose={close}
          onCloseAutoFocus={(event) => focusAfterClose(event, {})}
        />
      )}
    </>
  );
}
