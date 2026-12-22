import { ArrowDownIcon, ArrowUpIcon, EqualIcon } from "@/components/ui/icons";
import styles from "./PriorityTag.module.css";

const PRIORITIES = {
  alta: { label: "Alta", Icon: ArrowUpIcon, className: styles.high },
  media: { label: "Média", Icon: EqualIcon, className: styles.medium },
  baixa: { label: "Baixa", Icon: ArrowDownIcon, className: styles.low },
};

// Sempre ícone e palavra: a cor sozinha não informa quem não a distingue.
export default function PriorityTag({ priority }) {
  const { label, Icon, className } = PRIORITIES[priority];

  return (
    <span className={`${styles.tag} ${className}`}>
      <Icon />
      <span className="visually-hidden">Prioridade </span>
      {label}
    </span>
  );
}
