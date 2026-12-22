import Button from "@/components/ui/Button/Button";
import Dialog, { DialogClose } from "@/components/ui/Dialog/Dialog";

// Endereço antigo ou digitado errado: ?card= ou ?novo= que não existe neste quadro.
export default function CardNotFound({ kind, onClose, onCloseAutoFocus }) {
  const isCard = kind === "card";

  return (
    <Dialog
      open
      onOpenChange={onClose}
      onCloseAutoFocus={onCloseAutoFocus}
      title={isCard ? "Card não encontrado" : "Coluna não encontrada"}
      description={
        isCard
          ? "Ele pode ter sido arquivado ou apagado."
          : "Ela pode ter sido excluída. Escolha outra coluna para adicionar o card."
      }
    >
      <DialogClose asChild>
        <Button>Voltar ao quadro</Button>
      </DialogClose>
    </Dialog>
  );
}
