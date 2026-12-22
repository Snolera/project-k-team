import Link from "next/link";
import BoardMenu from "../BoardMenu/BoardMenu";
import ContextTag from "../ContextTag/ContextTag";
import styles from "./BoardCard.module.css";

function cardCountLabel(count) {
  if (count === 0) return "Nenhum card";
  return count === 1 ? "1 card" : `${count} cards`;
}

// O link cobre o card inteiro (::after), e o menu fica por cima dele.
// Assim não há um botão dentro de um link, o que confunde teclado e leitor de tela.
export default function BoardCard({ board }) {
  return (
    <article className={styles.card}>
      <div className={styles.main}>
        <h2 className={styles.name}>
          <Link href={`/quadros/${board.id}`} className={styles.link}>
            {board.name}
          </Link>
        </h2>
        <div className={styles.row}>
          <ContextTag context={board.context} />
          <span className={styles.meta}>{cardCountLabel(board.cardCount)}</span>
        </div>
      </div>
      <div className={styles.over}>
        <BoardMenu board={board} />
      </div>
    </article>
  );
}
