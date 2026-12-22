"use client";

import { AlertDialog } from "radix-ui";
import Button from "@/components/ui/Button/Button";
import dialogStyles from "@/components/ui/Dialog/Dialog.module.css";
import styles from "./ConfirmDialog.module.css";

// Confirmação de ação sem volta (HANDOFF 3). O Radix usa role="alertdialog", põe o foco
// inicial em "Cancelar" e não fecha com clique fora. Fica aberto enquanto `pending`, e se
// a ação falhar mostra `error` aqui mesmo.
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  pendingLabel,
  pending = false,
  error,
  onConfirm,
  onCancel,
  onCloseAutoFocus,
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !next && !pending && onCancel()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={dialogStyles.scrim}>
          <AlertDialog.Content className={dialogStyles.dialog} onCloseAutoFocus={onCloseAutoFocus}>
            <AlertDialog.Title className={dialogStyles.title}>{title}</AlertDialog.Title>
            <AlertDialog.Description className={dialogStyles.description}>
              {description}
            </AlertDialog.Description>
            <p role="alert" className={styles.error}>
              {error}
            </p>
            <div className={styles.actions}>
              <AlertDialog.Cancel asChild>
                <Button variant="ghost" disabled={pending}>
                  Cancelar
                </Button>
              </AlertDialog.Cancel>
              {/* Não usa AlertDialog.Action: ele fecharia antes da resposta do servidor. */}
              <Button variant="dangerSolid" loading={pending} onClick={onConfirm}>
                {pending ? pendingLabel : confirmLabel}
              </Button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Overlay>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
