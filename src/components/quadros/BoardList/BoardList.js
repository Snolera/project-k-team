import Link from "next/link";
import buttonStyles from "@/components/ui/Button/Button.module.css";
import EmptyState from "@/components/ui/EmptyState/EmptyState";
import { contextLabel } from "@/lib/boards";
import BoardCard from "../BoardCard/BoardCard";
import CreateBoardButton from "../CreateBoardButton/CreateBoardButton";
import styles from "./BoardList.module.css";

export default function BoardList({ boards, context }) {
  if (boards.length === 0 && context) {
    const label = contextLabel(context);
    return (
      <EmptyState
        title={`Nenhum quadro de ${label}`}
        text="Escolha outro contexto no filtro ou veja todos os quadros."
        action={
          // Navegar é link, não botão; ele só usa o visual do botão.
          <Link href="/quadros" className={`${buttonStyles.button} ${buttonStyles.secondary}`}>
            Ver todos os quadros
          </Link>
        }
      />
    );
  }

  if (boards.length === 0) {
    return (
      <EmptyState
        title="Nenhum quadro ainda"
        text="Crie um quadro para cada projeto. Ele já vem com as colunas Em Produção, Banco Dev e Documentações."
        action={<CreateBoardButton variant="secondary" />}
      />
    );
  }

  return (
    <ul className={styles.list}>
      {boards.map((board) => (
        <li key={board.id}>
          <BoardCard board={board} />
        </li>
      ))}
    </ul>
  );
}
