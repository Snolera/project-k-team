import Button from "@/components/ui/Button/Button";
import { PlusIcon } from "@/components/ui/icons";
import styles from "./AddCardButton.module.css";

// Fica sempre visível no fim da coluna: rosa claro na galeria e, a partir de 1024px, um
// botão de texto.
export default function AddCardButton({ columnName, onClick }) {
  return (
    <div className={styles.foot}>
      <Button
        block
        variant="secondary"
        icon={<PlusIcon />}
        className={styles.button}
        aria-label={`Adicionar card em ${columnName}`}
        data-add-card
        onClick={onClick}
      >
        Adicionar card
      </Button>
    </div>
  );
}
