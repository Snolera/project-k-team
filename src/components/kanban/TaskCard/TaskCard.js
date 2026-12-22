"use client";

import {
  AlertIcon,
  CalendarIcon,
  ChecklistIcon,
  DoubleCheckIcon,
  ImageIcon,
} from "@/components/ui/icons";
import { useToday } from "@/hooks/useToday";
import { formatDueDate, isLate } from "@/lib/cards";
import PriorityTag from "../PriorityTag/PriorityTag";
import styles from "./TaskCard.module.css";

const stopPropagation = (event) => event.stopPropagation();

// Resumo do card no quadro (RF13). O botão do título abre o card e, por CSS, cobre a
// área toda (HANDOFF 4). `menu` é o "Mover para", outro botão, por cima dessa área.
// returned: o servidor recusou a mudança de lugar e o card voltou.
// look: "ghost" (lugar original), "lifted" (levantado pelo teclado) ou "dragging" (segue o
// ponteiro). dragProps e openProps ligam o card e o título ao dnd-kit.
export default function TaskCard({
  card,
  menu,
  returned = false,
  look,
  dragProps,
  openProps,
  onOpen,
}) {
  const today = useToday();
  const { title, priority, dueDate, completedAt, checklistDone, checklistTotal, imageCount } = card;

  return (
    <article
      className={[styles.card, returned && styles.returned, look && styles[look]]
        .filter(Boolean)
        .join(" ")}
      data-card-id={card.id}
      {...dragProps}
    >
      <div className={styles.top}>
        <h3 className={styles.title}>
          <button
            type="button"
            className={styles.open}
            onClick={() => onOpen(card.id)}
            {...openProps}
          >
            <span className={styles.text}>{title}</span>
          </button>
        </h3>
        {menu && (
          // O botão do menu não arrasta o card.
          <div
            className={styles.menu}
            data-card-menu
            onMouseDown={stopPropagation}
            onTouchStart={stopPropagation}
          >
            {menu}
          </div>
        )}
      </div>
      <div className={styles.row}>
        <PriorityTag priority={priority} />
        {completedAt && (
          <span className={`${styles.badge} ${styles.done}`}>
            <DoubleCheckIcon />
            Concluído
          </span>
        )}
        {isLate(card, today) && (
          <span className={`${styles.badge} ${styles.late}`}>
            <AlertIcon />
            Atrasado
          </span>
        )}
        {dueDate && (
          <span className={styles.meta}>
            <CalendarIcon />
            <span className="visually-hidden">Prazo: </span>
            <time dateTime={dueDate}>{formatDueDate(dueDate)}</time>
          </span>
        )}
        {checklistTotal > 0 && (
          <span className={styles.meta}>
            <ChecklistIcon />
            <span aria-hidden="true">
              {checklistDone}/{checklistTotal}
            </span>
            <span className="visually-hidden">
              Checklist: {checklistDone} de {checklistTotal}
            </span>
          </span>
        )}
        {imageCount > 0 && (
          <span className={styles.meta}>
            <ImageIcon />
            <span aria-hidden="true">{imageCount}</span>
            <span className="visually-hidden">
              {imageCount === 1 ? "1 imagem" : `${imageCount} imagens`}
            </span>
          </span>
        )}
      </div>
    </article>
  );
}
