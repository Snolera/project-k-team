import Menu from "@/components/ui/Menu/Menu";
import { MoveIcon } from "@/components/ui/icons";
import { findCard } from "@/lib/pendingCards";

// "Mover para": troca de coluna e de posição sem arrastar (RF06, HANDOFF 4).
// trigger: botão que abre o menu; sem ele, vale o ícone usado no card do quadro.
export default function MoveMenu({ card, columns, onMove, trigger }) {
  const { column, index } = findCard(columns, card.id);
  const moveTo = (position) => () => onMove(card, { columnId: column.id, position });

  return (
    <Menu
      label={`Mover card ${card.title}`}
      title="Mover para"
      icon={<MoveIcon />}
      trigger={trigger}
      items={[
        ...columns
          .filter(({ id }) => id !== column.id)
          .map(({ id, name }) => ({
            id,
            label: name,
            onSelect: () => onMove(card, { columnId: id }),
          })),
        {
          id: "up",
          label: "Para cima",
          onSelect: moveTo(index - 1),
          disabledReason: index === 0 ? "Já é o primeiro da coluna." : null,
        },
        {
          id: "down",
          label: "Para baixo",
          onSelect: moveTo(index + 1),
          disabledReason: index === column.cards.length - 1 ? "Já é o último da coluna." : null,
        },
      ]}
    />
  );
}
