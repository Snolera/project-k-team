"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog/ConfirmDialog";
import { useToast } from "@/components/ui/Toast/Toast";
import { callAction } from "@/lib/actions";
import ArchivedDate from "../ArchivedDate/ArchivedDate";
import styles from "./ArchiveItem.module.css";

// Uma linha do Arquivo, de card ou de quadro.
// kind: "Card" | "Quadro". input: os ids que as actions recebem.
// blockedReason: por que não dá para restaurar agora.
// onGone: o item saiu do arquivo (restaurado ou apagado).
export default function ArchiveItem({
  kind,
  name,
  origin,
  archivedAt,
  input,
  restoreAction,
  deleteAction,
  deleteWarning,
  blockedReason,
  onGone,
}) {
  const [restoring, setRestoring] = useState(false);
  const [confirm, setConfirm] = useState({ open: false, pending: false, error: null });
  const deleteRef = useRef(null);
  const showToast = useToast();
  const target = `${kind.toLowerCase()} ${name}`;

  async function restore() {
    setRestoring(true);
    const result = await callAction(restoreAction, input);
    setRestoring(false);
    if (result.ok) {
      showToast({ kind: "success", message: `${kind} "${name}" restaurado.` });
      onGone();
      return;
    }
    showToast({
      kind: "error",
      message: `${kind} "${name}" não foi restaurado. ${result.error}`,
      action: result.canRetry ? { label: "Tentar de novo", onClick: restore } : undefined,
    });
  }

  // Por quê: apagar não tem volta. Aqui a tela espera o servidor confirmar, em vez de
  // mostrar o resultado antes, como em mover e arquivar.
  async function remove() {
    setConfirm({ open: true, pending: true, error: null });
    const result = await callAction(deleteAction, input);
    if (!result.ok) {
      setConfirm({ open: true, pending: false, error: result.error });
      return;
    }
    setConfirm({ open: false, pending: false, error: null });
    showToast({ kind: "success", message: `${kind} "${name}" apagado de vez.` });
    onGone();
  }

  return (
    <li className={styles.item}>
      <div className={styles.text}>
        <h2 className={styles.name}>{name}</h2>
        <p className={styles.meta}>{origin}</p>
        <p className={styles.meta}>
          <ArchivedDate value={archivedAt} />
        </p>
        {blockedReason && <p className={styles.blocked}>{blockedReason}</p>}
      </div>
      <div className={styles.actions}>
        <Button
          variant="secondary"
          aria-label={`Restaurar ${target}`}
          disabled={Boolean(blockedReason)}
          loading={restoring}
          onClick={restore}
        >
          Restaurar
        </Button>
        <Button
          ref={deleteRef}
          variant="danger"
          aria-label={`Apagar de vez ${target}`}
          disabled={restoring}
          onClick={() => setConfirm({ open: true, pending: false, error: null })}
        >
          Apagar de vez
        </Button>
      </div>
      <ConfirmDialog
        open={confirm.open}
        title={`Apagar "${name}" de vez?`}
        description={deleteWarning}
        confirmLabel="Apagar de vez"
        pendingLabel="Apagando…"
        pending={confirm.pending}
        error={confirm.error}
        onConfirm={remove}
        onCancel={() => setConfirm((current) => ({ ...current, open: false }))}
        // Ao cancelar, o foco volta para o botão que abriu a confirmação.
        onCloseAutoFocus={() => deleteRef.current?.focus()}
      />
    </li>
  );
}
