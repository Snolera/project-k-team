"use client";

import { useRef, useState } from "react";
import ConfirmDialog from "@/components/ui/ConfirmDialog/ConfirmDialog";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import Comment from "../Comment/Comment";
import CommentForm from "../CommentForm/CommentForm";
import PartFailure from "../PartFailure/PartFailure";
import styles from "./Comments.module.css";

const NEW = "novo";
const IDLE = { pending: false, error: null };

// Parte "Comentários" do card. parts: o que useCardParts devolve.
export default function Comments({ parts }) {
  const { comments, drafts } = parts;
  const [createdId, setCreatedId] = useState(null);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(IDLE);
  const rootRef = useRef(null);
  // Comentário que recebe o foco quando a confirmação fechar. Sem nenhum, o campo.
  const focusId = useRef(null);

  async function add(text) {
    const result = await parts.addComment(text);
    if (result.ok) setCreatedId(result.id);
    return result;
  }

  function askDelete(comment) {
    focusId.current = comment.id;
    setDeleting(IDLE);
    setToDelete(comment);
  }

  async function remove() {
    const index = comments.findIndex(({ id }) => id === toDelete.id);
    setDeleting({ pending: true, error: null });
    const result = await parts.removeComment(toDelete.id);
    setDeleting({ pending: false, error: result.ok ? null : result.error });
    if (!result.ok) return;
    focusId.current = comments[index + 1]?.id;
    setToDelete(null);
  }

  function restoreFocus(event) {
    event.preventDefault();
    const target =
      focusId.current &&
      rootRef.current?.querySelector(
        `[data-comment-id="${focusId.current}"] :is([data-delete-comment], textarea)`,
      );
    (target || rootRef.current?.querySelector("textarea"))?.focus();
  }

  if (parts.status === "loading") {
    return (
      <div className={styles.root}>
        <span className="visually-hidden">Carregando comentários</span>
        <Skeleton height={96} />
        <Skeleton width="40%" />
        <Skeleton height={44} />
      </div>
    );
  }

  if (parts.status === "error") return <PartFailure parts={parts} what="os comentários" />;

  return (
    <div ref={rootRef} className={styles.root}>
      <CommentForm
        label="Novo comentário"
        initial={drafts.get(NEW) ?? ""}
        submitLabel="Comentar"
        pendingLabel="Enviando…"
        onChange={(text) => drafts.set(NEW, text)}
        onSubmit={add}
      />

      {comments.length === 0 ? (
        <div>
          <p className={styles.emptyTitle}>Nenhum comentário ainda</p>
          <p className={styles.emptyText}>Registre como fez a tarefa ou o que decidiu.</p>
        </div>
      ) : (
        <ul className={styles.list}>
          {comments.map((comment) => (
            <Comment
              key={comment.id}
              comment={comment}
              parts={parts}
              takeFocus={comment.id === createdId}
              onDelete={() => askDelete(comment)}
            />
          ))}
        </ul>
      )}

      {toDelete && (
        <ConfirmDialog
          open
          title="Excluir comentário?"
          description="O comentário será apagado. Não dá para desfazer."
          confirmLabel="Excluir comentário"
          pendingLabel="Excluindo…"
          pending={deleting.pending}
          error={deleting.error}
          onConfirm={remove}
          onCancel={() => setToDelete(null)}
          onCloseAutoFocus={restoreFocus}
        />
      )}
    </div>
  );
}
