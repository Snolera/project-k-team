"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Tabs } from "radix-ui";
import ContextTag from "@/components/quadros/ContextTag/ContextTag";
import CardModal from "@/components/card/CardModal/CardModal";
import CardNotFound from "@/components/card/CardNotFound/CardNotFound";
import EmptyState from "@/components/ui/EmptyState/EmptyState";
import iconButtonStyles from "@/components/ui/IconButton/IconButton.module.css";
import { BackIcon } from "@/components/ui/icons";
import { ToastProvider } from "@/components/ui/Toast/Toast";
import { useOpenCard } from "@/hooks/useOpenCard";
import AddColumnButton from "../AddColumnButton/AddColumnButton";
import Column from "../Column/Column";
import ColumnTabs from "../ColumnTabs/ColumnTabs";
import styles from "./Board.module.css";

// Tela do quadro. As colunas e os cards vêm sempre do servidor; aqui ficam só a aba
// escolhida no celular e, na URL, o card aberto.
export default function Board({ board }) {
  const { columns } = board;
  const { opened, openCard, openNewCard, cardCreated, close } = useOpenCard(columns);
  // Recarregar com um card aberto mostra, no celular, a coluna dele.
  const [selected, setSelected] = useState(opened?.column?.id ?? columns[0]?.id);
  const [createdId, setCreatedId] = useState(null);
  const titleRef = useRef(null);
  const boardRef = useRef(null);
  const deletedId = useRef(null);
  const createdCardId = useRef(null);

  // A coluna escolhida pode ter sido excluída: nesse caso, vale a primeira.
  const active = columns.some((column) => column.id === selected) ? selected : columns[0]?.id;

  // Coluna nova entra no fim, muitas vezes fora da parte visível. Rolamos até ela
  // (e até a aba dela, no celular) quando ela chega do servidor.
  const createdArrived = columns.some((column) => column.id === createdId);
  useEffect(() => {
    if (!createdArrived) return;
    const root = boardRef.current;
    const targets = [
      root.querySelector(`[data-column-id="${createdId}"]`),
      root.querySelector('[role="tab"][aria-selected="true"]'),
    ];
    targets.forEach((target) => target?.scrollIntoView({ block: "nearest", inline: "nearest" }));
  }, [createdArrived, createdId]);

  // Por quê: a coluna excluída leva embora o botão que tinha o foco, e quem usa
  // teclado voltaria ao começo da página. Só agimos quando ela já saiu da tela:
  // antes disso, o menu ainda está fechando e pegaria o foco de volta.
  useEffect(() => {
    if (!deletedId.current || columns.some((column) => column.id === deletedId.current)) return;
    deletedId.current = null;
    titleRef.current?.focus();
  }, [columns]);

  // Devolve o foco ao card fechado. Card novo que não chegou a existir devolve ao
  // "Adicionar card" da coluna; sem nenhum dos dois, vai para o nome do quadro.
  function focusAfterClose(event, { cardId, columnId }) {
    event.preventDefault();
    const id = cardId ?? createdCardId.current;
    const target =
      boardRef.current?.querySelector(`[data-card-id="${id}"] button`) ??
      boardRef.current?.querySelector(`[data-column-id="${columnId}"] [data-add-card]`) ??
      titleRef.current;
    target?.focus();
  }

  function handleCreated(columnId) {
    setSelected(columnId);
    setCreatedId(columnId);
  }

  return (
    <ToastProvider raised>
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
            <AddColumnButton compact boardId={board.id} onCreated={handleCreated} />
          )}
        </header>

        {columns.length === 0 ? (
          <div className={styles.empty}>
            <EmptyState
              title="Nenhuma coluna ainda"
              text="As colunas mostram em que etapa cada card está. Adicione a primeira."
              action={<AddColumnButton boardId={board.id} onCreated={handleCreated} />}
            />
          </div>
        ) : (
          <Tabs.Root
            ref={boardRef}
            value={active}
            onValueChange={setSelected}
            className={styles.content}
          >
            <ColumnTabs columns={columns} />
            <div className={styles.columns}>
              {columns.map((column, index) => (
                <Column
                  key={column.id}
                  boardId={board.id}
                  column={column}
                  index={index}
                  columnCount={columns.length}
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
          </Tabs.Root>
        )}
      </main>

      {opened?.kind === "card" && (
        <CardModal
          key={opened.key}
          boardId={board.id}
          columnId={opened.column?.id}
          card={opened.card}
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
    </ToastProvider>
  );
}
