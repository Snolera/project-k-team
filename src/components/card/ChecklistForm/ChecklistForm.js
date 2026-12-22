"use client";

import { useState } from "react";
import Button from "@/components/ui/Button/Button";
import { DialogClose } from "@/components/ui/Dialog/Dialog";
import TextField from "@/components/ui/TextField/TextField";
import { CHECKLIST_TITLE_MAX } from "@/lib/checklists";
import styles from "./ChecklistForm.module.css";

// Título do checklist, para criar ou renomear. Fica dentro de um Dialog, que só fecha
// depois da resposta: se falhar, o texto continua aqui.
export default function ChecklistForm({ initial = "", submitLabel, onSubmit }) {
  const [title, setTitle] = useState(initial);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const text = title.trim();
    if (!text) {
      setError("Digite o título do checklist");
      return;
    }
    setPending(true);
    setError(null);
    const result = await onSubmit(text);
    setPending(false);
    if (!result.ok) setError(result.error);
  }

  return (
    <form className={styles.form} onSubmit={submit} noValidate>
      <TextField
        label="Título do checklist"
        placeholder="Ex: Antes de publicar"
        autoComplete="off"
        maxLength={CHECKLIST_TITLE_MAX}
        value={title}
        error={error}
        onChange={(event) => {
          setTitle(event.target.value);
          setError(null);
        }}
      />
      <div className={styles.actions}>
        <DialogClose asChild>
          <Button variant="ghost">Cancelar</Button>
        </DialogClose>
        <Button type="submit" loading={pending}>
          {pending ? "Salvando…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}
