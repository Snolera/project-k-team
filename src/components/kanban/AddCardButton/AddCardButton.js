import Button from "@/components/ui/Button/Button";
import { PlusIcon } from "@/components/ui/icons";
import styles from "./AddCardButton.module.css";

// No celular é o botão principal, no fim da tela; a partir de 768px é um botão de
// texto no fim da coluna (HANDOFF 5).
export default function AddCardButton({ columnName, onClick }) {
  return (
    <div className={styles.foot}>
      <Button
        block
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
