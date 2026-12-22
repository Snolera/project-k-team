import Button from "@/components/ui/Button/Button";
import { BackIcon, ForwardIcon } from "@/components/ui/icons";
import styles from "./CardSteps.module.css";

// Setas entre as partes do card, até 1023px (HANDOFF 3, "Card em partes").
export default function CardSteps({ steps, value, onChange, canAdvance }) {
  const previous = steps[value - 1];
  const next = steps[value + 1];

  return (
    <nav aria-label="Partes do card" className={styles.steps}>
      {previous && (
        <Button
          variant="ghost"
          icon={<BackIcon />}
          aria-label={`Voltar para ${previous}`}
          className={styles.previous}
          onClick={() => onChange(value - 1)}
        >
          {previous}
        </Button>
      )}
      {next && (
        <Button
          variant="secondary"
          aria-label={`Ir para ${next}`}
          className={styles.next}
          disabled={!canAdvance}
          onClick={() => onChange(value + 1)}
        >
          {next}
          <ForwardIcon />
        </Button>
      )}
    </nav>
  );
}
