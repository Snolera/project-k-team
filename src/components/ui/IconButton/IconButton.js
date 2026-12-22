import styles from "./IconButton.module.css";

// Botão só com ícone: `label` é obrigatório e vira o nome lido pelo leitor de
// tela. Use o nome do item: "Menu do quadro Loja", não só "Menu" (HANDOFF 4).
export default function IconButton({ label, icon, type = "button", className = "", ...props }) {
  return (
    <button
      type={type}
      aria-label={label}
      className={[styles.button, className].filter(Boolean).join(" ")}
      {...props}
    >
      {icon}
    </button>
  );
}
