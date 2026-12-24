"use client";

import { useEffect, useRef, useState } from "react";
import { createId } from "@/lib/ids";
import { patchById } from "@/lib/checklists";
import { uploadImage } from "@/lib/uploadImage";

// Fila de envio das imagens, uma por vez, para não disputar a conexão do celular.
// Vive no quadro: fechar o card não interrompe o envio, e a falha continua lá ao reabrir.
// onSent(image): a imagem foi registrada. onFailedAway(upload): falhou com o card fechado.
export function useImageUploads({ boardId, cardId, onSent, onFailedAway }) {
  const [uploads, setUploads] = useState([]);
  const queue = useRef(Promise.resolve());
  const openCardId = useRef(cardId);

  useEffect(() => {
    openCardId.current = cardId;
  }, [cardId]);

  const drop = (id) => setUploads((list) => list.filter((upload) => upload.id !== id));

  async function send({ id, name, file }) {
    setUploads((list) => patchById(list, id, { status: "sending" }));
    const result = await uploadImage({ boardId, cardId, attachmentId: id, file });
    if (result.ok) {
      drop(id);
      onSent({ id, name, url: result.url, createdAt: result.createdAt });
      return;
    }
    const { error, canRetry = false } = result;
    setUploads((list) => patchById(list, id, { status: "error", error, canRetry }));
    if (openCardId.current !== cardId) onFailedAway({ name, error });
  }

  function enqueue(upload) {
    queue.current = queue.current.then(() => send(upload));
  }

  function add(files) {
    const added = files.map((file) => ({
      id: createId(),
      cardId,
      file,
      name: file.name,
      status: "waiting",
    }));
    setUploads((list) => [...list, ...added]);
    added.forEach(enqueue);
  }

  // Mesmo id: o servidor reconhece o que já tiver chegado.
  function retry(upload) {
    setUploads((list) => patchById(list, upload.id, { status: "waiting" }));
    enqueue(upload);
  }

  return { uploads: uploads.filter((upload) => upload.cardId === cardId), add, retry, drop };
}
