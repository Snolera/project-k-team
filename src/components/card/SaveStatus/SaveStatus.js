import { formatTime } from "@/lib/cards";
import styles from "./SaveStatus.module.css";

function statusText({ kind, at }, exists) {
  if (kind === "saving") return "Salvando…";
  if (kind === "error") return "Não salvo";
  if (!exists) return "Card novo, ainda não salvo";
  return kind === "saved" ? `Salvo às ${formatTime(at)}` : "Salvo";
}

export default function SaveStatus({ status, exists }) {
  return (
    <p role="status" className={`${styles.status} ${status.kind === "error" ? styles.error : ""}`}>
      {statusText(status, exists)}
    </p>
  );
}
