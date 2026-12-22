"use client";

import Link from "next/link";
import Button from "@/components/ui/Button/Button";
import buttonStyles from "@/components/ui/Button/Button.module.css";
import EmptyState from "@/components/ui/EmptyState/EmptyState";
import styles from "./message.module.css";

export default function QuadroError({ retry }) {
  return (
    <main className={styles.page}>
      <div role="alert">
        <EmptyState
          titleAs="h1"
          title="Não foi possível carregar o quadro"
          text="Confira sua conexão e tente de novo."
          action={
            <div className={styles.actions}>
              <Button variant="secondary" onClick={() => retry()}>
                Tentar de novo
              </Button>
              <Link href="/quadros" className={`${buttonStyles.button} ${buttonStyles.ghost}`}>
                Ver todos os quadros
              </Link>
            </div>
          }
        />
      </div>
    </main>
  );
}
