"use client";

import { useRef, useState } from "react";
import Dialog from "@/components/ui/Dialog/Dialog";
import Menu from "@/components/ui/Menu/Menu";
import BoardForm from "../BoardForm/BoardForm";

const TITLES = { rename: "Renomear quadro", context: "Mudar contexto" };

// Menu "⋯" do quadro. Arquivar entra na F4, junto da tela de Arquivo.
export default function BoardMenu({ board }) {
  const [dialog, setDialog] = useState({ open: false, mode: "rename" });
  const triggerRef = useRef(null);
  const openingDialog = useRef(false);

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
