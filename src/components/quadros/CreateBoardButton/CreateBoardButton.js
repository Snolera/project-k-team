"use client";

import { useState } from "react";
import Button from "@/components/ui/Button/Button";
import Dialog from "@/components/ui/Dialog/Dialog";
import { PlusIcon } from "@/components/ui/icons";
import BoardForm from "../BoardForm/BoardForm";

// "Criar quadro" abre o formulário num diálogo. Ao fechar, o Radix devolve o
// foco a este botão, que era o elemento focado quando o diálogo abriu.
export default function CreateBoardButton({ variant = "primary", className }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant={variant} icon={<PlusIcon />} className={className} onClick={() => setOpen(true)}>
        Criar quadro
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Criar quadro">
        <BoardForm mode="create" onSuccess={() => setOpen(false)} />
      </Dialog>
    </>
  );
}
