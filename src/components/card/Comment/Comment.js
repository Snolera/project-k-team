"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import { formatDateTime } from "@/lib/cards";
import CommentForm from "../CommentForm/CommentForm";
import styles from "./Comment.module.css";

// takeFocus: o comentário acabou de ser criado aqui.
export default function Comment({ comment, parts, takeFocus, onDelete }) {
  const { id, body, createdAt, edited } = comment;
  // Edição que ficou pela metade ao fechar o card continua de onde parou.
  const [editing, setEditing] = useState(() => parts.drafts.has(id));
  const rootRef = useRef(null);
  const editRef = useRef(null);
  const focusEdit = useRef(false);
  const when = formatDateTime(createdAt);

  // Por quê: o foco no comentário novo o anuncia ao leitor de tela e, no celular, fecha
  // o teclado que estaria por cima dele.
  useEffect(() => {
    if (takeFocus) rootRef.current.focus();
  }, [takeFocus]);

  useEffect(() => {
    if (editing || !focusEdit.current) return;
    focusEdit.current = false;
    editRef.current?.focus();
  }, [editing]);

  function stopEditing() {
    parts.drafts.delete(id);
    focusEdit.current = true;
    setEditing(false);
  }

  async function save(text) {
    const result = text === body ? { ok: true } : await parts.editComment(id, text);
    if (result.ok) stopEditing();
    return result;
  }

  return (
    <li ref={rootRef} tabIndex={-1} className={styles.comment} data-comment-id={id}>
      <p className={styles.when}>
        <time dateTime={createdAt}>{when}</time>
        {edited && " (editado)"}
      </p>
      {editing ? (
        <CommentForm
          label="Editar comentário"
          initial={parts.drafts.get(id) ?? body}
          submitLabel="Salvar"
          pendingLabel="Salvando…"
          onChange={(text) => parts.drafts.set(id, text)}
          onSubmit={save}
          onCancel={stopEditing}
        />
      ) : (
        <>
          <p className={styles.body}>{body}</p>
          <div className={styles.actions}>
            <Button
              ref={editRef}
              variant="ghost"
              className={styles.action}
              aria-label={`Editar comentário de ${when}`}
              onClick={() => setEditing(true)}
            >
              Editar
            </Button>
            <Button
              variant="ghost"
              className={styles.action}
              aria-label={`Excluir comentário de ${when}`}
              data-delete-comment
              onClick={onDelete}
            >
              Excluir
            </Button>
          </div>
        </>
      )}
    </li>
  );
}
