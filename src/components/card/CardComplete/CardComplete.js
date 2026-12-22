import Button from "@/components/ui/Button/Button";
import { DoubleCheckIcon } from "@/components/ui/icons";
import { formatDate } from "@/lib/cards";
import styles from "./CardComplete.module.css";

// Ação principal do card aberto (HANDOFF 1). Card novo ainda não existe: fica desabilitada.
export default function CardComplete({ card, onChange }) {
  const completedAt = card?.completedAt;

  return (
    <div className={styles.complete}>
      {/* A região existe sempre, para o leitor de tela anunciar quando a data aparece. */}
      <p role="status" className={styles.date}>
        {completedAt && (
          <>
            <DoubleCheckIcon />
            Concluído em {formatDate(completedAt)}
          </>
        )}
      </p>
      <Button
        block
        variant={completedAt ? "secondary" : "primary"}
        disabled={!card}
        onClick={() => onChange(card, !completedAt)}
      >
        {completedAt ? "Desmarcar como concluído" : "Marcar como concluído"}
      </Button>
    </div>
  );
}
