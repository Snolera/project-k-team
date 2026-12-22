import { Tabs } from "radix-ui";
import AddCardButton from "../AddCardButton/AddCardButton";
import ColumnMenu from "../ColumnMenu/ColumnMenu";
import CountBadge from "../CountBadge/CountBadge";
import MoveMenu from "../MoveMenu/MoveMenu";
import TaskCard from "../TaskCard/TaskCard";
import styles from "./Column.module.css";

// forceMount: todas as colunas ficam no HTML. No celular o CSS mostra só a da aba
// escolhida; a partir de 768px mostra todas lado a lado.
export default function Column({
  boardId,
  column,
  index,
  columns,
  returnedId,
  onMoveCard,
  onDeleted,
  onOpenCard,
  onAddCard,
}) {
  return (
    <Tabs.Content value={column.id} forceMount className={styles.column} data-column-id={column.id}>
      <div className={styles.head}>
        {/* tabIndex -1: recebe o foco quando o card que o tinha sai da coluna. */}
        <h2 tabIndex={-1} className={styles.name}>
          {column.name}
        </h2>
        <CountBadge count={column.cards.length} />
        <div className={styles.menu}>
          <ColumnMenu
            boardId={boardId}
            column={column}
            index={index}
            columnCount={columns.length}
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
              <TaskCard
                card={card}
                returned={card.id === returnedId}
                onOpen={onOpenCard}
                menu={<MoveMenu card={card} columns={columns} onMove={onMoveCard} />}
              />
            </li>
          ))}
        </ul>
      )}
      <AddCardButton columnName={column.name} onClick={onAddCard} />
    </Tabs.Content>
  );
}
