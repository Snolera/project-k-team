import ButtonLink from "@/components/ui/ButtonLink/ButtonLink";
import { GITHUB_URL } from "@/lib/site";
import Reveal from "../Reveal/Reveal";
import shared from "../shared.module.css";
import styles from "./ClosingSection.module.css";

export default function ClosingSection() {
  return (
    <Reveal id="codigo" className={`${shared.anchor} ${styles.closing}`}>
      <div className={`${shared.wrap} ${styles.content}`}>
        {/* Em SVG porque o logo.png tem 48px e ficaria borrado neste tamanho. */}
        <svg className={styles.mark} viewBox="0 0 48 48" aria-hidden="true">
          <rect width="48" height="48" rx="10" fill="currentColor" />
          <path d="M12 11h8v10l8-10h10L27 24l11 13H28l-8-10v10h-8z" fill="var(--on-primary)" />
        </svg>
        <h2 className={shared.title}>Conheça o código do projeto</h2>
        <p className={shared.lead}>
          O K-TEAM é feito com Next.js, React, CSS Modules e PLpgSQL. O código está aberto no GitHub.
        </p>
        <ButtonLink href={GITHUB_URL} className={styles.action}>
          Código no GitHub
        </ButtonLink>
      </div>
    </Reveal>
  );
}
