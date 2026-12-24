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

const line = {
  ...base,
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

// Ícones dos selos e dos dados do card: 16px (new-trello.css, .nt-tag > svg).
const small = { ...line, width: 16, height: 16 };

export function CopyIcon() {
  return (
    <svg {...line}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

export function BackIcon() {
  return (
    <svg {...line}>
      <path d="M19 12H5M12 5l-7 7 7 7" />
    </svg>
  );
}

export function ForwardIcon() {
  return (
    <svg {...line}>
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

export function ChevronIcon() {
  return (
    <svg {...line}>
      <path d="M6 15l6-6 6 6" />
    </svg>
  );
}

export function MoveIcon() {
  return (
    <svg {...line}>
      <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />
    </svg>
  );
}

export function ArchiveIcon() {
  return (
    <svg {...line}>
      <rect x="3" y="4" width="18" height="5" rx="1" />
      <path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4" />
    </svg>
  );
}

export function CloseIcon() {
  return (
    <svg {...line}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function TrashIcon() {
  return (
    <svg {...line}>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
    </svg>
  );
}

export function ArrowUpIcon() {
  return (
    <svg {...small}>
      <path d="M12 19V5M6 11l6-6 6 6" />
    </svg>
  );
}

export function ArrowDownIcon() {
  return (
    <svg {...small}>
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

export function EqualIcon() {
  return (
    <svg {...small}>
      <path d="M5 9h14M5 15h14" />
    </svg>
  );
}

export function AlertIcon() {
  return (
    <svg {...small}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v6M12 16.5v.01" />
    </svg>
  );
}

export function DoubleCheckIcon() {
  return (
    <svg {...small}>
      <path d="M2 13l4 4L16 7M12 16l1 1L23 7" />
    </svg>
  );
}

export function CalendarIcon() {
  return (
    <svg {...small}>
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M4 10h16M8 3v4M16 3v4" />
    </svg>
  );
}

export function ChecklistIcon() {
  return (
    <svg {...small}>
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 12l3 3 5-6" />
    </svg>
  );
}

export function ImageIcon() {
  return (
    <svg {...small}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.5" />
      <path d="M4 18l5-4 3 2 4-4 5 4" />
    </svg>
  );
}

export function PauseIcon() {
  return (
    <svg {...line}>
      <path d="M9 5v14M15 5v14" />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg {...line}>
      <path d="M8 5l11 7-11 7z" />
    </svg>
  );
}
