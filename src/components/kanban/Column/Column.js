import { Tabs } from "radix-ui";
import AddCardButton from "../AddCardButton/AddCardButton";
import ColumnMenu from "../ColumnMenu/ColumnMenu";
import CountBadge from "../CountBadge/CountBadge";
import TaskCard from "../TaskCard/TaskCard";
import styles from "./Column.module.css";

// forceMount: todas as colunas ficam no HTML. No celular o CSS mostra só a da aba
// escolhida; a partir de 768px mostra todas lado a lado.
export default function Column({
  boardId,
  column,
  index,
  columnCount,
  onDeleted,
  onOpenCard,
  onAddCard,
}) {
  return (
    <Tabs.Content value={column.id} forceMount className={styles.column} data-column-id={column.id}>
      <div className={styles.head}>
        <h2 className={styles.name}>{column.name}</h2>
        <CountBadge count={column.cards.length} />
        <div className={styles.menu}>
          <ColumnMenu
            boardId={boardId}
            column={column}
            index={index}
            columnCount={columnCount}
            onDeleted={onDeleted}
          />
        </div>
      </div>
      {column.cards.length === 0 ? (
        <p className={styles.empty}>Nenhum card nesta coluna.</p>
      ) : (
        <ul className={styles.cards}>
          {column.cards.map((card) => (
            <li key={card.id}>
              <TaskCard card={card} onOpen={onOpenCard} />
            </li>
          ))}
        </ul>
      )}
      <AddCardButton columnName={column.name} onClick={onAddCard} />
    </Tabs.Content>
  );
}
