import ButtonLink from "@/components/ui/ButtonLink/ButtonLink";
import { GITHUB_URL } from "@/lib/site";
import Reveal from "../Reveal/Reveal";
import Screenshot from "../Screenshot/Screenshot";
import shared from "../shared.module.css";
import styles from "./Hero.module.css";

export default function Hero() {
  return (
    <Reveal id="inicio" className={`${shared.wrap} ${shared.anchor} ${styles.hero}`}>
      <div className={styles.text}>
        <h1 className={styles.title}>Saiba em que pé está cada projeto</h1>
        <div className={styles.side}>
          <p className={shared.lead}>
            O K-TEAM é um kanban pessoal para organizar estudo, vendas e trabalho. Cada tarefa vira
            um card e anda de coluna em coluna até ser publicada.
          </p>
          <ButtonLink href={GITHUB_URL} className={styles.action}>
            Código no GitHub
          </ButtonLink>
        </div>
      </div>
      <Screenshot
        desktop={{ src: "/landing/quadro-1280.webp", width: 2560, height: 1600 }}
        mobile={{ src: "/landing/quadro-360.webp", width: 720, height: 1480 }}
        alt="Quadro Loja de cursos no K-TEAM, com as tarefas separadas em colunas como Em Produção e Banco Dev"
        sizes="(min-width: 1200px) 1120px, 100vw"
        className={styles.shot}
        strip
        priority
      />
    </Reveal>
  );
}
