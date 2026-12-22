"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Tabs } from "radix-ui";
import { deleteBoard, restoreBoard } from "@/actions/boards";
import { deleteCard, restoreCard } from "@/actions/cards";
import buttonStyles from "@/components/ui/Button/Button.module.css";
import EmptyState from "@/components/ui/EmptyState/EmptyState";
import TabList from "@/components/ui/Tabs/TabList";
import { cardCountLabel, contextLabel } from "@/lib/boards";
import ArchiveItem from "../ArchiveItem/ArchiveItem";
import styles from "./ArchiveView.module.css";

const TABS = {
  cards: {
    label: "Cards",
    emptyTitle: "Nenhum card arquivado",
    emptyText: "Para arquivar, abra um card e escolha Arquivar card. Ele aparece aqui.",
    toItem: (card) => ({
      kind: "Card",
      name: card.title,
      origin: `Quadro ${card.boardName}, coluna ${card.columnName}`,
      input: { boardId: card.boardId, cardId: card.id },
      restoreAction: restoreCard,
      deleteAction: deleteCard,
      deleteWarning: "O card e tudo o que está nele serão apagados. Não dá para desfazer.",
      blockedReason: card.boardArchived
        ? "O quadro deste card também está arquivado. Restaure o quadro primeiro."
        : null,
    }),
  },
  quadros: {
    label: "Quadros",
    emptyTitle: "Nenhum quadro arquivado",
    emptyText: "Para arquivar, abra o menu de um quadro e escolha Arquivar. Ele aparece aqui.",
    toItem: (board) => ({
      kind: "Quadro",
      name: board.name,
      origin: `${contextLabel(board.context)}, ${cardCountLabel(board.cardCount).toLowerCase()}`,
      input: { boardId: board.id },
      restoreAction: restoreBoard,
      deleteAction: deleteBoard,
      deleteWarning: boardWarning(board.cardCount),
    }),
  },
};

function boardWarning(count) {
  const cards = { 0: "", 1: " e o card dele" }[count] ?? ` e os ${count} cards dele`;
  return `O quadro, as colunas${cards} serão apagados, inclusive o que já estava no arquivo. Não dá para desfazer.`;
}

// Arquivo (RF11, RF12). As duas abas já chegam prontas do servidor: trocar é imediato, e a
// URL (?aba=) só guarda a escolha para recarregar e compartilhar.
// lists: { cards: { items, total }, quadros: { items, total } }
export default function ArchiveView({ lists, initialTab }) {
  const [tab, setTab] = useState(initialTab);
  // Itens que saíram do arquivo e que a lista do servidor ainda pode trazer por um instante.
  const [gone, setGone] = useState(() => new Set());
  const viewRef = useRef(null);
  const lostFocus = useRef(false);

  // O item que saiu levou embora o botão com o foco. Devolvemos à aba atual, para quem usa
  // teclado não voltar ao começo da página.
  useEffect(() => {
    if (!lostFocus.current) return;
    lostFocus.current = false;
    viewRef.current.querySelector('[role="tab"][aria-selected="true"]')?.focus();
  }, [gone]);

  function changeTab(next) {
    setTab(next);
    window.history.replaceState(null, "", next === "cards" ? "/arquivo" : `/arquivo?aba=${next}`);
  }

  const entries = Object.entries(TABS).map(([value, config]) => {
    const { items, total } = lists[value];
    const visible = items.filter(({ id }) => !gone.has(id));
    return { ...config, value, items: visible, total: total - (items.length - visible.length) };
  });

  return (
    <Tabs.Root ref={viewRef} value={tab} onValueChange={changeTab} className={styles.view}>
      <TabList
        label="Arquivo"
        items={entries.map(({ value, label, total }) => ({
          value,
          label,
          count: total,
          countLabel: total === 1 ? "1 item" : `${total} itens`,
        }))}
      />
      {entries.map(({ value, items, total, emptyTitle, emptyText, toItem }) => (
        <Tabs.Content key={value} value={value} className={styles.panel}>
          {items.length < total && (
            <p className={styles.limit}>
              Mostrando os {items.length} mais recentes de {total}.
            </p>
          )}
          {items.length === 0 ? (
            <EmptyState
              title={emptyTitle}
              text={emptyText}
              action={
                <Link
                  href="/quadros"
                  className={`${buttonStyles.button} ${buttonStyles.secondary}`}
                >
                  Ver quadros
                </Link>
              }
            />
          ) : (
            <ul className={styles.list}>
              {items.map((item) => (
                <ArchiveItem
                  key={item.id}
                  archivedAt={item.archivedAt}
                  {...toItem(item)}
                  onGone={() => {
                    lostFocus.current = true;
                    setGone((current) => new Set(current).add(item.id));
                  }}
                />
              ))}
            </ul>
          )}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
