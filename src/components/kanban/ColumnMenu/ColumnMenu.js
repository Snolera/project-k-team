"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { deleteColumn, moveColumn } from "@/actions/columns";
import Dialog from "@/components/ui/Dialog/Dialog";
import Menu from "@/components/ui/Menu/Menu";
import { useToast } from "@/components/ui/Toast/Toast";
import { cardCountLabel } from "@/lib/boards";
import ColumnForm from "../ColumnForm/ColumnForm";

const CONNECTION_ERROR = {
  error: "Não foi possível salvar. Confira sua conexão e tente de novo.",
  canRetry: true,
};

// RN06: os arquivados também impedem a exclusão, e a pessoa não os vê na coluna.
function deleteBlockedReason({ totalCards, cards }) {
  if (totalCards === 0) return null;
  const archived = totalCards - cards.length;
  const detail = archived > 0 ? `, contando ${archived} no arquivo` : "";
  return `Só dá para excluir uma coluna vazia. Esta tem ${cardCountLabel(totalCards)}${detail}.`;
}

export default function ColumnMenu({ boardId, column, index, columnCount, onDeleted }) {
  const [renaming, setRenaming] = useState(false);
  const [pending, startTransition] = useTransition();
  const showToast = useToast();
  const triggerRef = useRef(null);
  const openingDialog = useRef(false);
  const moved = useRef(false);

  // Por quê: ao trocar a ordem, o navegador tira a coluna do lugar e ela pode
  // perder o foco. Devolvemos ao menu, para quem usa teclado mover de novo.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    triggerRef.current?.focus();
  }, [index]);

  function run(action, onSuccess) {
    if (pending) return;
    startTransition(async () => {
      let result;
      try {
        result = await action();
      } catch (error) {
        // Sessão expirada chega como redirecionamento ao login: deixamos o Next cuidar.
        unstable_rethrow(error);
        result = CONNECTION_ERROR;
      }

      if (result.ok) {
        onSuccess();
        return;
      }
      showToast({
        kind: "error",
        message: result.error,
        action: result.canRetry
          ? { label: "Tentar de novo", onClick: () => run(action, onSuccess) }
          : undefined,
      });
    });
  }

  function move(direction) {
    run(
      () => moveColumn({ boardId, columnId: column.id, direction }),
      () => {
        moved.current = true;
        const side = direction === "left" ? "esquerda" : "direita";
        showToast({ kind: "success", message: `Coluna ${column.name} movida para a ${side}.` });
      },
    );
  }

  function remove() {
    run(
      () => deleteColumn({ boardId, columnId: column.id }),
      () => {
        onDeleted();
        showToast({ kind: "success", message: `Coluna ${column.name} excluída.` });
      },
    );
  }

  return (
    <>
      <Menu
        label={`Menu da coluna ${column.name}`}
        triggerRef={triggerRef}
        items={[
          {
            label: "Renomear",
            onSelect: () => {
              openingDialog.current = true;
              setRenaming(true);
            },
          },
          {
            label: "Mover para a esquerda",
            onSelect: () => move("left"),
            disabledReason: index === 0 ? "Já é a primeira coluna." : null,
          },
          {
            label: "Mover para a direita",
            onSelect: () => move("right"),
            disabledReason: index === columnCount - 1 ? "Já é a última coluna." : null,
          },
          { label: "Excluir", onSelect: remove, disabledReason: deleteBlockedReason(column) },
        ]}
        // Mesmo cuidado do BoardMenu: se o diálogo está abrindo, o foco é dele.
        onCloseAutoFocus={(event) => {
          if (!openingDialog.current) return;
          openingDialog.current = false;
          event.preventDefault();
        }}
      />
      <Dialog
        open={renaming}
        onOpenChange={setRenaming}
        title="Renomear coluna"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          triggerRef.current?.focus();
        }}
      >
        <ColumnForm boardId={boardId} column={column} onSuccess={() => setRenaming(false)} />
      </Dialog>
    </>
  );
}
