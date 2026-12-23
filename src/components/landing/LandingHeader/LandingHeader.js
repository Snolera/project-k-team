import Link from "next/link";
import Brand from "@/components/ui/Brand/Brand";
import ButtonLink from "@/components/ui/ButtonLink/ButtonLink";
import shared from "../shared.module.css";
import styles from "./LandingHeader.module.css";

const LINKS = [
  { href: "#card", label: "O card" },
  { href: "#quadros", label: "Quadros" },
  { href: "#celular", label: "No celular" },
  { href: "#detalhes", label: "Detalhes" },
];

export default function LandingHeader() {
  return (
    <header className={styles.top}>
      <div className={`${shared.wrap} ${styles.bar}`}>
        <Link href="/" className={styles.logo}>
          <Brand />
        </Link>
        <nav aria-label="Seções" className={styles.links}>
          {LINKS.map(({ href, label }) => (
            <a key={href} href={href} className={styles.link}>
              {label}
            </a>
          ))}
        </nav>
        {/* prefetch desligado: senão o Next consultaria a sessão antes do clique. */}
        <ButtonLink href="/login" prefetch={false} variant="secondary" aria-label="Abrir o K-TEAM">
          Abrir
        </ButtonLink>
      </div>
    </header>
  );
}
