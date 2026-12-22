"use client";

import { Dialog as RadixDialog } from "radix-ui";
import styles from "./Dialog.module.css";

// O Radix cuida do que o HANDOFF pede para diálogos: role="dialog",
// aria-modal, título ligado, foco preso dentro, Esc fecha e o foco volta.
export default function Dialog({
  open,
  onOpenChange,
  title,
  description,
  onCloseAutoFocus,
  children,
}) {
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={styles.scrim}>
          <RadixDialog.Content
            className={styles.dialog}
            onCloseAutoFocus={onCloseAutoFocus}
            // Sem descrição, avisamos o Radix que ela não existe de propósito.
            {...(description ? {} : { "aria-describedby": undefined })}
          >
            <RadixDialog.Title className={styles.title}>{title}</RadixDialog.Title>
            {description && (
              <RadixDialog.Description className={styles.description}>
                {description}
              </RadixDialog.Description>
            )}
            {children}
          </RadixDialog.Content>
        </RadixDialog.Overlay>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

// Envolve o botão "Cancelar": fecha o diálogo sem precisar de estado extra.
export const DialogClose = RadixDialog.Close;
