import { signOut } from "@/actions/auth";
import Button from "@/components/ui/Button/Button";
import styles from "./AppBar.module.css";

// Barra das telas Quadros e Arquivo. O link "Arquivo" entra na F4, junto da tela.
export default function AppBar() {
  return (
    <header className={styles.bar}>
      <p className={styles.brand}>New-Kanban</p>
      <form action={signOut}>
        <Button type="submit" variant="ghost" className={styles.action}>
          Sair
        </Button>
      </form>
    </header>
  );
}
