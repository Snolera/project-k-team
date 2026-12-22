import { useDraggable } from "@dnd-kit/core";
import TaskCard from "../TaskCard/TaskCard";

// Card do quadro que também pode ser arrastado, com mouse, toque ou teclado.
// drag: o arrasto em andamento, se for deste card.
export default function DraggableCard({ card, drag, ...props }) {
  const { setNodeRef, setActivatorNodeRef, listeners, attributes } = useDraggable({ id: card.id });
  const look = drag && (drag.withKeyboard ? "lifted" : "ghost");

  return (
    <TaskCard
      card={card}
      look={look}
      dragProps={{ ref: setNodeRef, ...listeners }}
      // O teclado só começa o arrasto pelo título, que é quem recebe o foco. Do dnd-kit
      // usamos só as instruções: o título já é um botão.
      openProps={{ ref: setActivatorNodeRef, "aria-describedby": attributes["aria-describedby"] }}
      {...props}
    />
  );
}
