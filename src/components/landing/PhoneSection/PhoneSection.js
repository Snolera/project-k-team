import Image from "next/image";
import Reveal from "../Reveal/Reveal";
import shared from "../shared.module.css";
import styles from "./PhoneSection.module.css";

const SCREENS = [
  { src: "/landing/quadro-360.webp", alt: "Coluna Em Produção no celular, com quatro cards" },
  {
    src: "/landing/quadro-banco-360.webp",
    alt: "Coluna Banco Dev, com um pedaço das colunas vizinhas nas bordas",
  },
  {
    src: "/landing/card-360.webp",
    alt: "Card aberto em um painel que sobe da parte de baixo da tela",
  },
];

export default function PhoneSection() {
  return (
    <Reveal id="celular" className={`${shared.anchor} ${styles.band}`}>
      <div className={`${shared.wrap} ${styles.grid}`}>
        <div className={shared.head}>
          <h2 className={shared.title}>No celular, deslize entre as colunas</h2>
          <p className={`${shared.lead} ${styles.lead}`}>
            Cada coluna ocupa a tela, com um pedaço da próxima aparecendo na borda. Toque em um card
            e ele sobe em um painel, sem tirar você do quadro.
          </p>
        </div>
        {/* tabIndex: sem ele, quem usa teclado não consegue deslizar a fila. */}
        <ul className={styles.phones} tabIndex={0} aria-label="Telas do K-TEAM no celular">
          {SCREENS.map(({ src, alt }) => (
            <li key={src} className={styles.phone}>
              <Image
                src={src}
                alt={alt}
                width={720}
                height={1480}
                sizes="280px"
                className={styles.image}
              />
            </li>
          ))}
        </ul>
      </div>
    </Reveal>
  );
}
