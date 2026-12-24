"use client";

import { useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog/ConfirmDialog";
import Dialog from "@/components/ui/Dialog/Dialog";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import { CopyIcon, PlusIcon } from "@/components/ui/icons";
import { createRetryId } from "@/lib/ids";
import Checklist from "../Checklist/Checklist";
import ChecklistForm from "../ChecklistForm/ChecklistForm";
import CopyChecklists from "../CopyChecklists/CopyChecklists";
import PartFailure from "../PartFailure/PartFailure";
import styles from "./Checklists.module.css";

function deleteWarning({ items }) {
  if (items.length === 0) return "Não dá para desfazer.";
  const what = items.length === 1 ? "O item dele também será excluído" : `Os ${items.length} itens dele também serão excluídos`;
  return `${what}. Não dá para desfazer.`;
}

// Parte "Checklists" do card. parts: o que useCardParts devolve.
export default function Checklists({ parts }) {
  // { kind: "create" | "copy" | "rename" | "delete", checklist? }
  const [dialog, setDialog] = useState(null);
  const [deleting, setDeleting] = useState({ pending: false, error: null });
  const [retryId] = useState(createRetryId);
  const rootRef = useRef(null);
  const addRef = useRef(null);
  // Quem recebe o foco quando a janela fechar. Sem ninguém, "Adicionar checklist".
  const focusTarget = useRef(null);

  const menuOf = (id) => `[data-checklist-id="${id}"] [data-checklist-menu] button`;

  function openDialog(kind, checklist) {
    focusTarget.current = checklist ? menuOf(checklist.id) : null;
    setDeleting({ pending: false, error: null });
    setDialog({ kind, checklist });
  }

  function restoreFocus(event) {
    event.preventDefault();
    const target = focusTarget.current && rootRef.current?.querySelector(focusTarget.current);
    (target || addRef.current)?.focus();
  }

  async function create(title) {
    const id = retryId.idFor(title);
    const result = await parts.addChecklist(id, title);
    if (result.ok) {
      retryId.reset();
      // O próximo passo natural é pôr itens nele.
      focusTarget.current = `[data-checklist-id="${id}"] [data-add-item]`;
      setDialog(null);
    }
    return result;
  }

  function openCopy() {
    openDialog("copy");
    focusTarget.current = "[data-copy-checklists]";
  }

  async function copy(copies) {
    const result = await parts.copyFrom(copies);
    if (result.ok) setDialog(null);
    return result;
  }

  async function rename(title) {
    const { id, title: old } = dialog.checklist;
    const result = title === old ? { ok: true } : await parts.rename(id, title);
    if (result.ok) setDialog(null);
    return result;
  }

  async function remove() {
    setDeleting({ pending: true, error: null });
    const result = await parts.removeChecklist(dialog.checklist.id);
    setDeleting({ pending: false, error: result.ok ? null : result.error });
    if (result.ok) {
      focusTarget.current = null;
      setDialog(null);
    }
  }

  if (parts.status === "loading") {
    return (
      <div className={styles.root}>
        <span className="visually-hidden">Carregando checklists</span>
        <Skeleton width="50%" height={24} />
        <Skeleton height={8} />
        <Skeleton height={44} />
        <Skeleton height={44} />
      </div>
    );
  }

  if (parts.status === "error") return <PartFailure parts={parts} what="os checklists" />;

  return (
    <div ref={rootRef} className={styles.root}>
      {parts.checklists.length === 0 && (
        <div>
          <p className={styles.emptyTitle}>Nenhum checklist ainda</p>
          <p className={styles.emptyText}>Divida a tarefa em passos e marque o que já fez.</p>
        </div>
      )}

      {parts.checklists.map((checklist) => (
        <Checklist
          key={checklist.id}
          checklist={checklist}
          parts={parts}
          onRename={() => openDialog("rename", checklist)}
          onDelete={() => openDialog("delete", checklist)}
        />
      ))}

      <div className={styles.add}>
        <Button
          ref={addRef}
          variant="secondary"
          icon={<PlusIcon />}
          onClick={() => openDialog("create")}
        >
          Adicionar checklist
        </Button>
        <Button
          variant="secondary"
          icon={<CopyIcon />}
          data-copy-checklists
          onClick={openCopy}
        >
          Copiar de outro card
        </Button>
      </div>

      <Dialog
        open={dialog?.kind === "create" || dialog?.kind === "rename"}
        onOpenChange={() => setDialog(null)}
        title={dialog?.kind === "rename" ? "Renomear checklist" : "Novo checklist"}
        onCloseAutoFocus={restoreFocus}
      >
        <ChecklistForm
          initial={dialog?.checklist?.title}
          submitLabel={dialog?.kind === "rename" ? "Salvar título" : "Criar checklist"}
          onSubmit={dialog?.kind === "rename" ? rename : create}
        />
      </Dialog>

      <Dialog
        open={dialog?.kind === "copy"}
        onOpenChange={() => setDialog(null)}
        title="Copiar de outro card"
        onCloseAutoFocus={restoreFocus}
      >
        <CopyChecklists readSources={parts.readSources} onCopy={copy} />
      </Dialog>

      {dialog?.kind === "delete" && (
        <ConfirmDialog
          open
          title={`Excluir "${dialog.checklist.title}"?`}
          description={deleteWarning(dialog.checklist)}
          confirmLabel="Excluir checklist"
          pendingLabel="Excluindo…"
          pending={deleting.pending}
          error={deleting.error}
          onConfirm={remove}
          onCancel={() => setDialog(null)}
          onCloseAutoFocus={restoreFocus}
        />
      )}
    </div>
  );
}
