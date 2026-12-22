"use client";

import { useActionState } from "react";
import { changeBoardContext, createBoard, renameBoard } from "@/actions/boards";
import Button from "@/components/ui/Button/Button";
import ChoiceGroup from "@/components/ui/ChoiceGroup/ChoiceGroup";
import { DialogClose } from "@/components/ui/Dialog/Dialog";
import TextField from "@/components/ui/TextField/TextField";
import { BOARD_CONTEXT_OPTIONS, BOARD_NAME_MAX } from "@/lib/boards";
import styles from "./BoardForm.module.css";

// Um formulário para as três ações: criar (nome e contexto), renomear (só nome)
// e mudar contexto (só contexto). Fica dentro de um Dialog.
const MODES = {
  create: { action: createBoard, submit: "Criar quadro", name: true, context: true },
  rename: { action: renameBoard, submit: "Salvar nome", name: true, context: false },
  context: { action: changeBoardContext, submit: "Salvar contexto", name: false, context: true },
};

export default function BoardForm({ mode, board, onSuccess }) {
  const config = MODES[mode];

  const [state, formAction, pending] = useActionState(
    async (previousState, formData) => {
      const result = await config.action(previousState, formData);
      // Só fecha depois da resposta do servidor: se falhar, o texto continua aqui.
      if (result.ok) onSuccess(result);
      return result;
    },
    { values: { name: board?.name ?? "", context: board?.context ?? "" } },
  );

  const values = state.values ?? {};

  return (
    // noValidate: as mensagens vêm do servidor, sempre no mesmo formato e em português.
    <form action={formAction} className={styles.form} noValidate>
      {state.error && (
        <div role="alert" className={styles.alert}>
          {state.error}
        </div>
      )}

      {board && <input type="hidden" name="boardId" value={board.id} />}

      {config.name && (
        <TextField
          label="Nome do quadro"
          name="name"
          placeholder="Ex: Loja de cursos"
          autoComplete="off"
          maxLength={BOARD_NAME_MAX}
          defaultValue={values.name}
          error={state.fieldErrors?.name?.[0]}
        />
      )}

      {config.context && (
        <ChoiceGroup
          legend="Contexto"
          name="context"
          options={BOARD_CONTEXT_OPTIONS}
          defaultValue={values.context}
          error={state.fieldErrors?.context?.[0]}
        />
      )}

      <div className={styles.actions}>
        <DialogClose asChild>
          <Button variant="ghost">Cancelar</Button>
        </DialogClose>
        <Button type="submit" loading={pending}>
          {pending ? "Salvando…" : config.submit}
        </Button>
      </div>
    </form>
  );
}
