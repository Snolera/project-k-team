"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Button from "@/components/ui/Button/Button";
import IconButton from "@/components/ui/IconButton/IconButton";
import { CloseIcon } from "@/components/ui/icons";
import styles from "./Toast.module.css";

const SUCCESS_DURATION = 6000;
// Com "Desfazer", a pessoa precisa de mais tempo para ler e decidir (HANDOFF 3).
const ACTION_DURATION = 10000;

const ToastContext = createContext(null);

// showToast({ kind: "success" | "error", message, action: { label, onClick } })
export function useToast() {
  return useContext(ToastContext);
}

function ToastMessage({ toast, raised, onClose }) {
  const [paused, setPaused] = useState(false);

  // Sucesso some sozinho; erro fica até a pessoa fechar (HANDOFF 3). A contagem
  // para enquanto o mouse ou o foco está no aviso, para dar tempo de ler.
  useEffect(() => {
    if (paused || toast.kind === "error") return undefined;
    const timer = setTimeout(onClose, toast.action ? ACTION_DURATION : SUCCESS_DURATION);
    return () => clearTimeout(timer);
  }, [paused, toast.kind, toast.action, onClose]);

  return (
    <div
      className={[styles.toast, toast.kind === "error" && styles.error, raised && styles.raised]
        .filter(Boolean)
        .join(" ")}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <p className={styles.message}>{toast.message}</p>
      {toast.action && (
        <Button
          variant="ghost"
          onClick={() => {
            onClose();
            toast.action.onClick();
          }}
        >
          {toast.action.label}
        </Button>
      )}
      <IconButton label="Fechar aviso" icon={<CloseIcon />} onClick={onClose} />
    </div>
  );
}

// Um aviso por vez: o novo substitui o anterior.
// raised: no celular, sobe o aviso para não cobrir o botão do fim da tela (HANDOFF 5).
export function ToastProvider({ children, raised = false }) {
  const [toast, setToast] = useState(null);

  const showToast = useCallback((next) => {
    // id novo a cada aviso: a contagem recomeça mesmo se o texto for igual.
    setToast((current) => ({ ...next, id: (current?.id ?? 0) + 1 }));
  }, []);
  const close = useCallback(() => setToast(null), []);

  const message = toast && (
    <ToastMessage key={toast.id} toast={toast} raised={raised} onClose={close} />
  );

  return (
    <ToastContext value={showToast}>
      {children}
      {/* As duas regiões ficam sempre na página: o leitor de tela só anuncia o que
          muda dentro de uma região que já existia. */}
      <div role="status">{toast?.kind === "success" && message}</div>
      <div role="alert">{toast?.kind === "error" && message}</div>
    </ToastContext>
  );
}
