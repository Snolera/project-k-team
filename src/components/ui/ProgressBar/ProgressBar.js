import styles from "./ProgressBar.module.css";

// label: nome lido pelo leitor de tela ("Progresso de Publicar"). O texto ao lado garante
// que "completo" não dependa só da cor verde.
export default function ProgressBar({ value, max, label }) {
  const complete = value === max;
  const text = `${value} de ${max}${complete ? ", completo" : ""}`;

  return (
    <div className={`${styles.progress} ${complete ? styles.complete : ""}`}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={text}
        className={styles.track}
      >
        <span className={styles.fill} style={{ width: `${(value / max) * 100}%` }} />
      </div>
      <span className={styles.text}>{text}</span>
    </div>
  );
}
