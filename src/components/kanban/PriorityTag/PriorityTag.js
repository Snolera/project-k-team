import { ArrowDownIcon, ArrowUpIcon, EqualIcon } from "@/components/ui/icons";
import styles from "./PriorityTag.module.css";

// tone é a cor: a mesma classe aqui e na escolha de prioridade do card aberto.
export const PRIORITIES = {
  alta: { label: "Alta", Icon: ArrowUpIcon, tone: "high" },
  media: { label: "Média", Icon: EqualIcon, tone: "medium" },
  baixa: { label: "Baixa", Icon: ArrowDownIcon, tone: "low" },
};

// Sempre ícone e palavra: a cor sozinha não informa quem não a distingue.
export default function PriorityTag({ priority }) {
  const { label, Icon, tone } = PRIORITIES[priority];

  return (
    <span className={`${styles.tag} ${styles[tone]}`}>
      <Icon />
      <span className="visually-hidden">Prioridade </span>
      {label}
    </span>
  );
}
