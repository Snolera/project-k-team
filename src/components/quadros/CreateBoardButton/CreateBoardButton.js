"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/Button/Button";
import Dialog from "@/components/ui/Dialog/Dialog";
import { PlusIcon } from "@/components/ui/icons";
import BoardForm from "../BoardForm/BoardForm";

// "Criar quadro" abre o formulário num diálogo e, ao salvar, o quadro novo
// (doc 2.4). Se a pessoa cancelar, o Radix devolve o foco a este botão.
export default function CreateBoardButton({ variant = "primary", className }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  function openNewBoard({ boardId }) {
    setOpen(false);
    router.push(`/quadros/${boardId}`);
  }

  return (
    <>
      <Button variant={variant} icon={<PlusIcon />} className={className} onClick={() => setOpen(true)}>
        Criar quadro
      </Button>
      <Dialog open={open} onOpenChange={setOpen} title="Criar quadro">
        <BoardForm mode="create" onSuccess={openNewBoard} />
      </Dialog>
    </>
  );
}
