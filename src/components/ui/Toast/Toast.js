"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import Button from "@/components/ui/Button/Button";
import IconButton from "@/components/ui/IconButton/IconButton";
import { CloseIcon } from "@/components/ui/icons";
import styles from "./Toast.module.css";

const SUCCESS_DURATION = 6000;
// Com "Desfazer", a pessoa precisa de mais tempo para ler e decidir (HANDOFF 3).
const ACTION_DURATION = 10000;

const ToastContext = createContext(null);
// Separado do showToast: quem só dispara avisos não redesenha a cada aviso.
const ToastStateContext = createContext(null);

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
          className={styles.action}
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

// As duas regiões ficam sempre na página: o leitor de tela só anuncia o que muda dentro
// de uma região que já existia.
function ToastRegions({ toast, raised, onClose }) {
  const message = toast && (
    <ToastMessage key={toast.id} toast={toast} raised={raised} onClose={onClose} />
  );
  return (
    <>
      <div role="status">{toast?.kind === "success" && message}</div>
      <div role="alert">{toast?.kind === "error" && message}</div>
    </>
  );
}

// Lugar dos avisos dentro de uma janela que prende o foco, como o card aberto.
// Por quê: fora dela, Tab não chega ao "Desfazer", e o clique contaria como clique fora
// e fecharia a janela. Enquanto existir, os avisos aparecem aqui e não no fim da página.
export function ToastOutlet() {
  const { setHosted, ...regions } = useContext(ToastStateContext);
  useLayoutEffect(() => {
    setHosted(true);
    return () => setHosted(false);
  }, [setHosted]);
  return <ToastRegions {...regions} />;
}

// Um aviso por vez: o novo substitui o anterior.
// raised: no celular, sobe o aviso para não cobrir o botão do fim da tela (HANDOFF 5).
export function ToastProvider({ children, raised = false }) {
  const [toast, setToast] = useState(null);
  const [hosted, setHosted] = useState(false);

  const showToast = useCallback((next) => {
    // id novo a cada aviso: a contagem recomeça mesmo se o texto for igual.
    setToast((current) => ({ ...next, id: (current?.id ?? 0) + 1 }));
  }, []);
  const close = useCallback(() => setToast(null), []);

  const regions = { toast, raised, onClose: close };

  return (
    <ToastContext value={showToast}>
      <ToastStateContext value={{ ...regions, setHosted }}>
        {children}
        {!hosted && <ToastRegions {...regions} />}
      </ToastStateContext>
    </ToastContext>
  );
}
