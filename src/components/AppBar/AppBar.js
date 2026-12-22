import { signOut } from "@/actions/auth";
import Button from "@/components/ui/Button/Button";
import NavLinks from "./NavLinks/NavLinks";
import styles from "./AppBar.module.css";

// Barra das telas Quadros e Arquivo.
export default function AppBar() {
  return (
    <header className={styles.bar}>
      <p className={styles.brand}>K-TEAM</p>
      <NavLinks className={styles.action} />
      <form action={signOut}>
        <Button type="submit" variant="ghost" className={styles.action}>
          Sair
        </Button>
      </form>
    </header>
  );
}
