import MoveMenu from "@/components/kanban/MoveMenu/MoveMenu";
import Button from "@/components/ui/Button/Button";
import { MoveIcon } from "@/components/ui/icons";
import { findCard } from "@/lib/pendingCards";
import styles from "./CardColumn.module.css";

// Em que coluna o card aberto está, com o "Mover para".
export default function CardColumn({ card, columns, onMove }) {
  const { column, index } = findCard(columns, card.id);

  return (
    <div className={styles.row}>
      <p role="status" className={styles.place}>
        <span className={styles.label}>Coluna</span>
        <span className={styles.name}>{column.name}</span>
        <span className={styles.position}>
          Posição {index + 1} de {column.cards.length}
        </span>
      </p>
      <MoveMenu
        card={card}
        columns={columns}
        onMove={onMove}
        trigger={
          <Button variant="secondary" icon={<MoveIcon />} className={styles.button}>
            Mover para
          </Button>
        }
      />
    </div>
  );
}
