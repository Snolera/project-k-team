"use client";

import { useRef, useState } from "react";
import { archiveBoard, restoreBoard } from "@/actions/boards";
import Dialog from "@/components/ui/Dialog/Dialog";
import Menu from "@/components/ui/Menu/Menu";
import { useToast } from "@/components/ui/Toast/Toast";
import { callAction } from "@/lib/actions";
import { BOARDS_TITLE_ID } from "@/lib/boards";
import BoardForm from "../BoardForm/BoardForm";

const TITLES = { rename: "Renomear quadro", context: "Mudar contexto" };

// Menu "⋯" do quadro. Arquivar não pede confirmação porque dá para desfazer (HANDOFF 3).
export default function BoardMenu({ board }) {
  const [dialog, setDialog] = useState({ open: false, mode: "rename" });
  const triggerRef = useRef(null);
  const openingDialog = useRef(false);
  const archiving = useRef(false);
  const showToast = useToast();

  function showError(message, { error, canRetry }, retry) {
    showToast({
      kind: "error",
      message: `${message} ${error}`,
      action: canRetry ? { label: "Tentar de novo", onClick: retry } : undefined,
    });
  }

  async function archive() {
    if (archiving.current) return;
    archiving.current = true;
    const result = await callAction(archiveBoard, { boardId: board.id });
    archiving.current = false;
    if (!result.ok) {
      showError(`O quadro "${board.name}" não foi arquivado.`, result, archive);
      return;
    }
    // O quadro vai sair da lista e levar este botão. O foco passa antes para o título.
    if ([triggerRef.current, document.body, null].includes(document.activeElement)) {
      document.getElementById(BOARDS_TITLE_ID)?.focus();
    }
    showToast({
      kind: "success",
      message: `Quadro "${board.name}" arquivado.`,
      action: { label: "Desfazer", onClick: restore },
    });
  }

  async function restore() {
    const result = await callAction(restoreBoard, { boardId: board.id });
    if (!result.ok) {
      showError(`O quadro "${board.name}" não foi restaurado.`, result, restore);
      return;
    }
    showToast({ kind: "success", message: `Quadro "${board.name}" restaurado.` });
  }

  function openDialog(mode) {
    openingDialog.current = true;
    setDialog({ open: true, mode });
  }

  function closeDialog() {
    // O modo continua o mesmo: o título não troca durante a animação de saída.
    setDialog((current) => ({ ...current, open: false }));
  }

  return (
    <>
      <Menu
        label={`Menu do quadro ${board.name}`}
        triggerRef={triggerRef}
        items={[
          { label: "Renomear", onSelect: () => openDialog("rename") },
          { label: "Mudar contexto", onSelect: () => openDialog("context") },
          { label: "Arquivar", onSelect: archive },
        ]}
        // Por quê: ao fechar, o menu devolve o foco ao botão "⋯". Se um diálogo
        // está abrindo, isso tiraria o foco do campo; então deixamos o diálogo cuidar.
        onCloseAutoFocus={(event) => {
          if (!openingDialog.current) return;
          openingDialog.current = false;
          event.preventDefault();
        }}
      />
      <Dialog
        open={dialog.open}
        onOpenChange={(open) => !open && closeDialog()}
        title={TITLES[dialog.mode]}
        // O diálogo foi aberto por um item do menu, que já sumiu da tela.
        // Devolvemos o foco ao botão "⋯", de onde a pessoa partiu (HANDOFF 4).
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
      >
        <BoardForm key={dialog.mode} mode={dialog.mode} board={board} onSuccess={closeDialog} />
      </Dialog>
    </>
  );
}
