import styles from "./EmptyState.module.css";

// Estado vazio: uma frase sobre o que houve e a próxima ação (HANDOFF 3).
// titleAs="h1" quando ele é a página inteira, para ela ter um título principal.
export default function EmptyState({ title, text, action, titleAs: Title = "h2" }) {
  return (
    <section className={styles.empty}>
      <Title className={styles.title}>{title}</Title>
      {text && <p className={styles.text}>{text}</p>}
      {action}
    </section>
  );
}
