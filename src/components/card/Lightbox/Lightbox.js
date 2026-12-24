"use client";

import { Dialog } from "radix-ui";
import dialogStyles from "@/components/ui/Dialog/Dialog.module.css";
import IconButton from "@/components/ui/IconButton/IconButton";
import { CloseIcon } from "@/components/ui/icons";
import CardImage from "../CardImage/CardImage";
import styles from "./Lightbox.module.css";

// Imagem ampliada, por cima do card. Esc fecha só esta janela (HANDOFF 4).
export default function Lightbox({ image, onExpired, onClose, onCloseAutoFocus }) {
  return (
    <Dialog.Root open onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className={dialogStyles.scrim}>
          <Dialog.Content
            className={styles.lightbox}
            aria-describedby={undefined}
            onCloseAutoFocus={onCloseAutoFocus}
          >
            <div className={styles.bar}>
              <Dialog.Title className={styles.title}>{image.name}</Dialog.Title>
              <Dialog.Close asChild>
                <IconButton label="Fechar imagem" icon={<CloseIcon />} />
              </Dialog.Close>
            </div>
            <CardImage
              image={image}
              onExpired={onExpired}
              className={styles.image}
              fallback={
                <p role="alert">Não foi possível mostrar a imagem. Feche e tente de novo.</p>
              }
            />
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
