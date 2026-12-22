import { useEffect, useRef } from "react";
import styles from "./DropPlace.module.css";

// Lugar onde o card arrastado vai entrar. follow: no teclado não há ponteiro para rolar a
// tela, então ela acompanha o destino.
export default function DropPlace({ position, follow }) {
  const ref = useRef(null);
  useEffect(() => {
    if (follow) ref.current.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [follow, position]);

  return (
    <div ref={ref} aria-hidden="true" className={styles.place}>
      Soltar aqui
    </div>
  );
}
