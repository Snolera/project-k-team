"use client";

import { useId, useState } from "react";
import { PlusIcon } from "@/components/ui/icons";
import buttonStyles from "@/components/ui/Button/Button.module.css";
import { IMAGE_TYPES, IMAGES_PER_CARD } from "@/lib/attachments";
import styles from "./ImageUpload.module.css";

const plural = (count) => (count === 1 ? "1 imagem" : `${count} imagens`);

// Escolher imagens para enviar. count: já anexadas; sending: ainda na fila.
export default function ImageUpload({ inputRef, count, sending, onFiles }) {
  const hintId = useId();
  const [notice, setNotice] = useState(null);
  const room = Math.max(0, IMAGES_PER_CARD - count - sending);

  function choose(event) {
    const files = [...event.target.files];
    // Limpa para poder escolher o mesmo arquivo de novo.
    event.target.value = "";
    const accepted = files.slice(0, room);
    const left = files.length - accepted.length;
    setNotice(
      left > 0
        ? `${left === 1 ? "1 imagem ficou" : `${left} imagens ficaram`} de fora: o limite é de ${IMAGES_PER_CARD} por card.`
        : null,
    );
    if (accepted.length > 0) onFiles(accepted);
  }

  return (
    <div className={styles.upload}>
      {/* O campo real cobre o botão: funciona com clique, toque, teclado e leitor de tela. */}
      <label className={`${buttonStyles.button} ${buttonStyles.secondary} ${styles.file}`}>
        <PlusIcon />
        Anexar imagens
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={IMAGE_TYPES.join(",")}
          aria-describedby={hintId}
          disabled={room === 0}
          onChange={choose}
        />
      </label>
      <div id={hintId} className={styles.hint}>
        <p>PNG, JPG ou WEBP, até 10 MB cada.</p>
        <p>Não envie prints com senhas ou dados de outras pessoas.</p>
        {room === 0 && sending === 0 && (
          <p>Este card chegou ao limite. Exclua uma imagem para enviar outra.</p>
        )}
      </div>
      <p role="status" className={styles.count}>
        {sending > 0 ? `Enviando ${plural(sending)}…` : `${count} de ${plural(IMAGES_PER_CARD)}`}
      </p>
      <p role="alert" className={styles.notice}>
        {notice}
      </p>
    </div>
  );
}
