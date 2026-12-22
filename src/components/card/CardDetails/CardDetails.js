import { PRIORITIES } from "@/components/kanban/PriorityTag/PriorityTag";
import ChoiceGroup from "@/components/ui/ChoiceGroup/ChoiceGroup";
import TextField from "@/components/ui/TextField/TextField";
import { CARD_PRIORITIES, formatDate } from "@/lib/cards";
import styles from "./CardDetails.module.css";

const PRIORITY_OPTIONS = CARD_PRIORITIES.map((value) => {
  const { label, Icon, tone } = PRIORITIES[value];
  return { value, label, tone, icon: <Icon /> };
});

export default function CardDetails({ draft, createdAt, onChange, onCommit }) {
  return (
    <div className={styles.details}>
      <ChoiceGroup
        legend="Prioridade"
        name="priority"
        options={PRIORITY_OPTIONS}
        defaultValue={draft.priority}
        onChange={(priority) => {
          onChange({ priority });
          onCommit();
        }}
      />
      <TextField
        label="Prazo"
        type="date"
        max="9999-12-31"
        // Não controlado (defaultValue): o React apagaria a data digitada pela metade.
        defaultValue={draft.dueDate}
        onChange={(event) => {
          // Por quê: com a data incompleta, o navegador entrega "". Salvar isso
          // apagaria o prazo enquanto a pessoa ainda digita o novo.
          if (!event.target.validity.badInput) onChange({ dueDate: event.target.value });
        }}
        onBlur={onCommit}
      />
      {createdAt && <p className={styles.created}>Criado em {formatDate(createdAt)}</p>}
    </div>
  );
}
