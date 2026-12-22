"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Tabs } from "radix-ui";
import ContextTag from "@/components/quadros/ContextTag/ContextTag";
import EmptyState from "@/components/ui/EmptyState/EmptyState";
import iconButtonStyles from "@/components/ui/IconButton/IconButton.module.css";
import { BackIcon } from "@/components/ui/icons";
import { ToastProvider } from "@/components/ui/Toast/Toast";
import AddColumnButton from "../AddColumnButton/AddColumnButton";
import Column from "../Column/Column";
import ColumnTabs from "../ColumnTabs/ColumnTabs";
import styles from "./Board.module.css";

// Tela do quadro. As colunas e os cards vêm sempre do servidor; aqui fica só a
// aba escolhida no celular.
export default function Board({ board }) {
  const { columns } = board;
  const [selected, setSelected] = useState(columns[0]?.id);
  const [createdId, setCreatedId] = useState(null);
  const titleRef = useRef(null);
  const boardRef = useRef(null);
  const deletedId = useRef(null);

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

  function handleCreated(columnId) {
    setSelected(columnId);
    setCreatedId(columnId);
  }

  return (
    <ToastProvider>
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
                  onDeleted={() => {
                    deletedId.current = column.id;
                  }}
                />
              ))}
            </div>
          </Tabs.Root>
        )}
      </main>
    </ToastProvider>
  );
}
