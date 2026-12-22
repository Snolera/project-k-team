import { AlertIcon } from "@/components/ui/icons";
import styles from "./CharCounter.module.css";

// O texto visível é lido junto do campo (aria-describedby). O anúncio em voz alta
// só acontece ao chegar ao limite, e não a cada letra (HANDOFF 4).
export default function CharCounter({ id, value, max }) {
  const full = value >= max;

  return (
    <>
      <p id={id} className={`${styles.counter} ${full ? styles.full : ""}`}>
        {full && <AlertIcon />}
        {full && "Limite atingido: "}
        {value} de {max} caracteres
      </p>
      <span role="status" className="visually-hidden">
        {full && "Limite de caracteres atingido"}
      </span>
    </>
  );
}
