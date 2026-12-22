"use client";

import { useState } from "react";
import Button from "@/components/ui/Button/Button";
import Dialog from "@/components/ui/Dialog/Dialog";
import { PlusIcon } from "@/components/ui/icons";
import ColumnForm from "../ColumnForm/ColumnForm";
import styles from "./AddColumnButton.module.css";

// compact: no celular mostra só o ícone; o aria-label mantém o nome (HANDOFF 5).
export default function AddColumnButton({ boardId, onCreated, compact = false }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        variant="secondary"
        icon={<PlusIcon />}
        aria-label="Adicionar coluna"
        className={compact ? styles.compact : ""}
        onClick={() => setOpen(true)}
      >
        <span className={styles.text}>Adicionar coluna</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Adicionar coluna">
        <ColumnForm
          boardId={boardId}
          onSuccess={({ columnId }) => {
            setOpen(false);
            onCreated(columnId);
          }}
        />
      </Dialog>
    </>
  );
}
