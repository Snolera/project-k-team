import styles from "./Button.module.css";

const VARIANTS = {
  primary: styles.primary,
  secondary: styles.secondary,
  ghost: styles.ghost,
  danger: styles.danger,
  dangerSolid: styles.dangerSolid,
};

// Rosa cheio (primary) é só da ação principal da tela (HANDOFF 2).
export default function Button({
  variant = "primary",
  block = false,
  loading = false,
  icon = null,
  type = "button",
  disabled = false,
  className = "",
  children,
  ...props
}) {
  const classes = [styles.button, VARIANTS[variant], block && styles.block, className]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type={type}
      className={classes}
      // Bloqueado enquanto carrega: evita enviar a mesma ação duas vezes.
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <span className={styles.spinner} aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}
