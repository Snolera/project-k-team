import { contextLabel } from "@/lib/boards";
import styles from "./ContextTag.module.css";

// Os três contextos têm a mesma cor: o selo informa pela palavra (HANDOFF 3).
export default function ContextTag({ context }) {
  return <span className={styles.tag}>{contextLabel(context)}</span>;
}
