import { Fragment } from "react";
import { useDroppable } from "@dnd-kit/core";
import { Tabs } from "radix-ui";
import AddCardButton from "../AddCardButton/AddCardButton";
import ColumnMenu from "../ColumnMenu/ColumnMenu";
import CountBadge from "../CountBadge/CountBadge";
import DraggableCard from "../DraggableCard/DraggableCard";
import DropPlace from "../DropPlace/DropPlace";
import MoveMenu from "../MoveMenu/MoveMenu";
import styles from "./Column.module.css";

// forceMount: todas as colunas ficam no HTML. No celular o CSS mostra só a da aba
// escolhida; a partir de 768px mostra todas lado a lado.
export default function Column({
  boardId,
  column,
  index,
  columns,
  returnedId,
  drag,
  onMoveCard,
  onDeleted,
  onOpenCard,
  onAddCard,
}) {
  const { setNodeRef } = useDroppable({ id: column.id });
  // Posição do "Soltar aqui" entre os outros cards. Se nada mudaria, ele não aparece.
  const dropAt = drag?.moved && drag.target.columnId === column.id ? drag.target.position : null;
  const others = column.cards.filter((card) => card.id !== drag?.card.id);
  const dropPlace = dropAt !== null && (
    <li key="soltar">
      <DropPlace position={dropAt} follow={drag.withKeyboard} />
    </li>
  );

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
      {/* O destino fica dentro da área que rola: assim o dnd-kit rola a coluna sozinho
          quando o card arrastado chega perto da borda. */}
      <div className={styles.scroll}>
        <div ref={setNodeRef}>
          {column.cards.length === 0 && !dropPlace ? (
            <p className={styles.empty}>Nenhum card nesta coluna.</p>
          ) : (
            <ul className={styles.cards}>
              {column.cards.map((card) => (
                <Fragment key={card.id}>
                  {others[dropAt]?.id === card.id && dropPlace}
                  <li>
                    <DraggableCard
                      card={card}
                      drag={card.id === drag?.card.id ? drag : null}
                      returned={card.id === returnedId}
                      onOpen={onOpenCard}
                      menu={<MoveMenu card={card} columns={columns} onMove={onMoveCard} />}
                    />
                  </li>
                </Fragment>
              ))}
              {dropAt === others.length && dropPlace}
            </ul>
          )}
        </div>
      </div>
      <AddCardButton columnName={column.name} onClick={onAddCard} />
    </Tabs.Content>
  );
}
