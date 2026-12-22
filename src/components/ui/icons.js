// Ícones decorativos: o nome acessível vem sempre do botão que os contém.
const base = { width: 20, height: 20, viewBox: "0 0 24 24", "aria-hidden": true, focusable: false };

export function MoreIcon() {
  return (
    <svg {...base} fill="currentColor">
      <circle cx="5" cy="12" r="1.75" />
      <circle cx="12" cy="12" r="1.75" />
      <circle cx="19" cy="12" r="1.75" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg {...base} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
