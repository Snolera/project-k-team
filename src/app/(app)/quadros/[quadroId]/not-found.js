import Link from "next/link";
import buttonStyles from "@/components/ui/Button/Button.module.css";
import EmptyState from "@/components/ui/EmptyState/EmptyState";
import styles from "./message.module.css";

export default function QuadroNotFound() {
  return (
    <main className={styles.page}>
      <EmptyState
        titleAs="h1"
        title="Quadro não encontrado"
        text="Ele pode ter sido arquivado ou o endereço está errado."
        action={
          <Link href="/quadros" className={`${buttonStyles.button} ${buttonStyles.secondary}`}>
            Ver todos os quadros
          </Link>
        }
      />
    </main>
  );
}
