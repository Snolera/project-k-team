import Reveal from "../Reveal/Reveal";
import Screenshot from "../Screenshot/Screenshot";
import shared from "../shared.module.css";
import styles from "./BoardsSection.module.css";

export default function BoardsSection() {
  return (
    <Reveal
      id="quadros"
      className={`${shared.wrap} ${shared.anchor} ${shared.section} ${styles.boards}`}
    >
      <div className={shared.head}>
        <h2 className={shared.title}>Um quadro para cada projeto</h2>
        <p className={shared.lead}>
          Separe por contexto: estudo, venda ou empresa. O filtro mostra só o que importa agora.
        </p>
      </div>
      <Screenshot
        desktop={{ src: "/landing/quadros-1280.webp", width: 2560, height: 992 }}
        mobile={{ src: "/landing/quadros-360.webp", width: 720, height: 1480 }}
        alt="Lista com seis quadros e filtro por Estudo, Venda e Empresa"
        className={styles.shot}
      />
    </Reveal>
  );
}
