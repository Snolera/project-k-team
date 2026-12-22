"use client";

import { useId, useState } from "react";
import fieldStyles from "../TextField/TextField.module.css";
import styles from "./PasswordField.module.css";

export default function PasswordField({ label, error, id, ...props }) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const errorId = error ? `${inputId}-error` : undefined;
  const [visible, setVisible] = useState(false);

  return (
    <div className={fieldStyles.field}>
      <label className={fieldStyles.label} htmlFor={inputId}>
        {label}
      </label>
      <div className={styles.wrapper}>
        <input
          id={inputId}
          type={visible ? "text" : "password"}
          autoComplete="current-password"
          className={`${fieldStyles.input} ${styles.input}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={errorId}
          {...props}
        />
        {/* O nome lido ("Mostrar senha") contém o texto visível ("Mostrar"),
            para quem usa comando de voz conseguir acionar (WCAG 2.5.3). */}
        <button
          type="button"
          className={styles.toggle}
          aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </div>
      {error && (
        <p id={errorId} className={fieldStyles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
