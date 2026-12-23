import { AUTHOR_NAME } from "@/lib/site";
import shared from "../shared.module.css";
import styles from "./LandingFooter.module.css";

export default function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`${shared.wrap} ${styles.content}`}>
        <p>K-TEAM, projeto pessoal de {AUTHOR_NAME}</p>
        <p>Next.js, React e CSS Modules, com o design system Turno</p>
      </div>
    </footer>
  );
}
