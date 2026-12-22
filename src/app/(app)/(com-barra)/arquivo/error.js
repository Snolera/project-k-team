"use client";

import Button from "@/components/ui/Button/Button";
import styles from "../page.module.css";

export default function ArquivoError({ retry }) {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Arquivo</h1>
      <div role="alert" className={styles.alert}>
        <p>Não foi possível carregar o arquivo. Confira sua conexão e tente de novo.</p>
        <Button variant="secondary" className={styles.alertAction} onClick={() => retry()}>
          Tentar de novo
        </Button>
      </div>
    </main>
  );
}
