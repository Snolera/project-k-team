import styles from "./Skeleton.module.css";

// Bloco cinza no lugar do conteúdo que ainda vai chegar. Fica escondido do
// leitor de tela: quem usa o Skeleton deve pôr um texto "Carregando ..." (HANDOFF 4).
export default function Skeleton({ width = "100%", height = 16, className = "" }) {
  return (
    <span
      aria-hidden="true"
      className={[styles.skeleton, className].filter(Boolean).join(" ")}
      style={{ width, height }}
    />
  );
}
