import { useId } from "react";
import fieldStyles from "../TextField/TextField.module.css";
import styles from "./TextArea.module.css";

// Campo de texto longo. `describedBy` liga um texto de fora, como o contador.
export default function TextArea({ label, describedBy, className = "", ...props }) {
  const id = useId();

  return (
    <div className={fieldStyles.field}>
      <label className={fieldStyles.label} htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        className={[fieldStyles.input, styles.textarea, className].filter(Boolean).join(" ")}
        aria-describedby={describedBy}
        {...props}
      />
    </div>
  );
}
