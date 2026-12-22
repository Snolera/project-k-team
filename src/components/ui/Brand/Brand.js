import Image from "next/image";
import logo from "./logo.png";
import styles from "./Brand.module.css";

// Marca do app: o ícone é a letra K. Com o alt, o leitor de tela lê "K-TEAM".
// O tamanho do ícone acompanha o do texto em volta.
export default function Brand() {
  return (
    <span className={styles.brand}>
      <Image src={logo} alt="K" className={styles.icon} unoptimized />
      -TEAM
    </span>
  );
}
