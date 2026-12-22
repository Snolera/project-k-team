"use client";

import { useActionState } from "react";
import { createColumn, renameColumn } from "@/actions/columns";
import formStyles from "@/components/quadros/BoardForm/BoardForm.module.css";
import Button from "@/components/ui/Button/Button";
import { DialogClose } from "@/components/ui/Dialog/Dialog";
import TextField from "@/components/ui/TextField/TextField";
import { COLUMN_NAME_MAX } from "@/lib/columns";

// Sem `column`, cria; com `column`, renomeia. Fica dentro de um Dialog.
export default function ColumnForm({ boardId, column, onSuccess }) {
  const action = column ? renameColumn : createColumn;

  const [state, formAction, pending] = useActionState(
    async (previousState, formData) => {
      const result = await action(previousState, formData);
      // Só fecha depois da resposta do servidor: se falhar, o texto continua aqui.
      if (result.ok) onSuccess(result);
      return result;
    },
    { values: { name: column?.name ?? "" } },
  );

  return (
    <form action={formAction} className={formStyles.form} noValidate>
      {state.error && (
        <div role="alert" className={formStyles.alert}>
          {state.error}
        </div>
      )}

      <input type="hidden" name="boardId" value={boardId} />
      {column && <input type="hidden" name="columnId" value={column.id} />}

      <TextField
        label="Nome da coluna"
        name="name"
        placeholder="Ex: Em revisão"
        autoComplete="off"
        maxLength={COLUMN_NAME_MAX}
        defaultValue={state.values?.name}
        error={state.fieldErrors?.name?.[0]}
      />

      <div className={formStyles.actions}>
        <DialogClose asChild>
          <Button variant="ghost">Cancelar</Button>
        </DialogClose>
        <Button type="submit" loading={pending}>
          {pending ? "Salvando…" : column ? "Salvar nome" : "Adicionar coluna"}
        </Button>
      </div>
    </form>
  );
}
