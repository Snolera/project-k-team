"use client";

import Button from "@/components/ui/Button/Button";
import styles from "../page.module.css";

// Error boundary da lista. Em produção o Next não repassa a mensagem do
// servidor, então o texto daqui é fixo. retry() busca os quadros de novo.
export default function QuadrosError({ retry }) {
  return (
    <main className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>Quadros</h1>
      </div>
      <div role="alert" className={styles.alert}>
        <p>Não foi possível carregar os quadros. Confira sua conexão e tente de novo.</p>
        <Button variant="secondary" className={styles.alertAction} onClick={() => retry()}>
          Tentar de novo
        </Button>
      </div>
    </main>
  );
}
