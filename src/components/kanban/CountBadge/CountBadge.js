import { cardCountLabel } from "@/lib/boards";
import styles from "./CountBadge.module.css";

// Na tela aparece só o número; o leitor de tela ouve "3 cards".
export default function CountBadge({ count, className = "" }) {
  return (
    <span className={`${styles.count} ${className}`}>
      <span aria-hidden="true">{count}</span>
      <span className="visually-hidden">{cardCountLabel(count)}</span>
    </span>
  );
}
