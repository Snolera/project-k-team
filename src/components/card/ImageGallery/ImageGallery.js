"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog/ConfirmDialog";
import IconButton from "@/components/ui/IconButton/IconButton";
import { TrashIcon } from "@/components/ui/icons";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import { formatDateTime } from "@/lib/cards";
import CardImage from "../CardImage/CardImage";
import ImageUpload from "../ImageUpload/ImageUpload";
import Lightbox from "../Lightbox/Lightbox";
import PartFailure from "../PartFailure/PartFailure";
import styles from "./ImageGallery.module.css";

const IDLE = { pending: false, error: null };

// Parte "Imagens" do card. parts: o que useCardParts devolve.
export default function ImageGallery({ parts }) {
  const { images, imageUploads, renewImages } = parts;
  const { uploads } = imageUploads;
  const [openId, setOpenId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(IDLE);
  const [renewFailed, setRenewFailed] = useState(false);
  const rootRef = useRef(null);
  const inputRef = useRef(null);
  // Imagem cujo botão de excluir recebe o foco quando a confirmação fechar.
  const focusId = useRef(null);

  const opened = images.find(({ id }) => id === openId);
  const failures = uploads.filter(({ status }) => status === "error");
  const sending = uploads.filter(({ status }) => status !== "error");

  const find = (id, selector) =>
    id && rootRef.current?.querySelector(`[data-image-id="${id}"] ${selector}`);

  function askDelete(image) {
    focusId.current = image.id;
    setDeleting(IDLE);
    setToDelete(image);
  }

  async function remove() {
    const index = images.findIndex(({ id }) => id === toDelete.id);
    setDeleting({ pending: true, error: null });
    const result = await parts.removeImage(toDelete.id);
    setDeleting({ pending: false, error: result.ok ? null : result.error });
    if (!result.ok) return;
    focusId.current = images[index + 1]?.id;
    setToDelete(null);
  }

  async function renew() {
    setRenewFailed(!(await renewImages()));
  }

  if (parts.status === "loading") {
    return (
      <div className={styles.root}>
        <span className="visually-hidden">Carregando imagens</span>
        <Skeleton height={136} />
        <Skeleton height={96} />
      </div>
    );
  }

  if (parts.status === "error") return <PartFailure parts={parts} what="as imagens" />;

  return (
    <div ref={rootRef} className={styles.root}>
      <ImageUpload
        inputRef={inputRef}
        count={images.length}
        sending={sending.length}
        onFiles={imageUploads.add}
      />

      {failures.length > 0 && (
        <ul className={styles.failures}>
          {failures.map((upload) => (
            <li key={upload.id} className={styles.failure}>
              <p role="alert">
                <strong>{upload.name}</strong>: {upload.error}
              </p>
              <div className={styles.actions}>
                {upload.canRetry && (
                  <Button
                    variant="secondary"
                    aria-label={`Tentar de novo: ${upload.name}`}
                    onClick={() => {
                      imageUploads.retry(upload);
                      // O botão some: sem isto, o foco cairia fora do card.
                      inputRef.current?.focus();
                    }}
                  >
                    Tentar de novo
                  </Button>
                )}
                <Button
                  variant="ghost"
                  aria-label={`Dispensar aviso: ${upload.name}`}
                  onClick={() => {
                    imageUploads.drop(upload.id);
                    inputRef.current?.focus();
                  }}
                >
                  Dispensar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {renewFailed && (
        <p role="alert" className={styles.renewFailed}>
          Não foi possível carregar as imagens. Confira sua conexão e tente de novo.
        </p>
      )}

      {images.length === 0 && uploads.length === 0 ? (
        <div>
          <p className={styles.emptyTitle}>Nenhuma imagem ainda</p>
          <p className={styles.emptyText}>Anexe um print para lembrar como ficou.</p>
        </div>
      ) : (
        <ul className={styles.images}>
          {images.map((image) => (
            <li key={image.id} className={styles.image} data-image-id={image.id}>
              <CardImageButton
                image={image}
                onExpired={renewImages}
                onRenew={renew}
                onOpen={() => setOpenId(image.id)}
              />
              <div className={styles.foot}>
                <div className={styles.info}>
                  <p className={styles.name} title={image.name}>
                    {image.name}
                  </p>
                  <time dateTime={image.createdAt}>{formatDateTime(image.createdAt)}</time>
                </div>
                <IconButton
                  label={`Excluir imagem ${image.name}`}
                  icon={<TrashIcon />}
                  data-delete-image
                  onClick={() => askDelete(image)}
                />
              </div>
            </li>
          ))}
          {sending.map((upload) => (
            <li key={upload.id} className={styles.image}>
              <div className={styles.placeholder}>
                {upload.status === "sending" ? "Enviando…" : "Na fila"}
              </div>
              <p className={styles.name}>{upload.name}</p>
            </li>
          ))}
        </ul>
      )}

      {opened && (
        <Lightbox
          image={opened}
          onExpired={renewImages}
          onClose={() => setOpenId(null)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            find(opened.id, "[data-open-image]")?.focus();
          }}
        />
      )}

      {toDelete && (
        <ConfirmDialog
          open
          title="Excluir imagem?"
          description={`"${toDelete.name}" será apagada. Não dá para desfazer.`}
          confirmLabel="Excluir imagem"
          pendingLabel="Excluindo…"
          pending={deleting.pending}
          error={deleting.error}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            (find(focusId.current, "[data-delete-image]") || inputRef.current)?.focus();
          }}
        />
      )}
    </div>
  );
}

// Miniatura que abre a imagem ampliada. Sem conseguir mostrar, vira "Carregar de novo".
function CardImageButton({ image, onExpired, onRenew, onOpen }) {
  return (
    <CardImage
      image={image}
      onExpired={onExpired}
      wrap={(img) => (
        <button
          type="button"
          className={styles.open}
          aria-label={`Ampliar ${image.name}`}
          data-open-image
          onClick={onOpen}
        >
          {img}
        </button>
      )}
      className={styles.thumb}
      fallback={
        <div className={styles.placeholder}>
          <p>Não carregou</p>
          <Button
            variant="ghost"
            aria-label={`Carregar de novo: ${image.name}`}
            onClick={onRenew}
          >
            Carregar de novo
          </Button>
        </div>
      }
    />
  );
}
