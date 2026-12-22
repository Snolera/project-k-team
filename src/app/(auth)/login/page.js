import LoginForm from "@/components/auth/LoginForm/LoginForm";
import { safeNextPath } from "@/lib/redirect";
import styles from "./page.module.css";

export const metadata = { title: "Entrar · New-Kanban" };

// Quem já está logado nem chega aqui: o proxy.js manda para /quadros.
export default async function LoginPage({ searchParams }) {
  const { next } = await searchParams;

  return (
    <main className={styles.screen}>
      <div className={styles.box}>
        <div className={styles.head}>
          <h1 className={styles.title}>New-Kanban</h1>
          <p className={styles.text}>Entre com seu e-mail e senha.</p>
        </div>
        <LoginForm next={safeNextPath(next)} />
      </div>
    </main>
  );
}
