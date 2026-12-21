import styles from "./page.module.css";

// Temporária (F1): confirma que fonte, tokens e build funcionam.
// Na F2/F3 esta rota passa a levar para /quadros ou /login.
export default function Home() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>New-Kanban</h1>
      <p className={styles.text}>Base do projeto pronta. As telas chegam nas próximas fases.</p>
    </main>
  );
}
