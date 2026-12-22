import { useId } from "react";
import fieldStyles from "../TextField/TextField.module.css";
import styles from "./ChoiceGroup.module.css";

// Escolha única com rádios nativos dentro de fieldset + legend: o navegador já
// troca a opção com as setas e o leitor de tela lê o nome do grupo (HANDOFF 4).
// options: [{ value, label, icon?, tone?: "high" | "medium" | "low" }]
export default function ChoiceGroup({
  legend,
  name,
  options,
  defaultValue,
  error,
  onChange,
}) {
  const errorId = `${useId()}-error`;

  return (
    <fieldset className={styles.group} aria-describedby={error ? errorId : undefined}>
      <legend className={`${fieldStyles.label} ${styles.legend}`}>{legend}</legend>
      <div className={styles.choices}>
        {options.map((option) => (
          <label key={option.value} className={styles.choice}>
            <input
              type="radio"
              name={name}
              value={option.value}
              defaultChecked={defaultValue === option.value}
              onChange={onChange && (() => onChange(option.value))}
            />
            <span className={styles[option.tone]}>
              {option.icon}
              {option.label}
            </span>
          </label>
        ))}
      </div>
      {error && (
        <p id={errorId} className={fieldStyles.error}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
