import styles from "./EmptyState.module.css";

// Estado vazio: uma frase sobre o que houve e a próxima ação (HANDOFF 3).
export default function EmptyState({ title, text, action }) {
  return (
    <section className={styles.empty}>
      <h2 className={styles.title}>{title}</h2>
      {text && <p className={styles.text}>{text}</p>}
      {action}
    </section>
  );
}
