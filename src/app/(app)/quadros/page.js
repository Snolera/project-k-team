import { requireUser } from "@/lib/supabase/auth";
import styles from "./page.module.css";

export const metadata = { title: "Quadros · New-Kanban" };

// Provisória (F2): só confirma o login. A lista de quadros entra na F3.
export default async function QuadrosPage() {
  await requireUser();

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Quadros</h1>
      <p className={styles.text}>Você entrou. A lista de quadros chega na próxima fase.</p>
    </main>
  );
}
