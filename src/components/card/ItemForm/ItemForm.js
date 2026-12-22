"use client";

import { useEffect, useId, useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import TextArea from "@/components/ui/TextArea/TextArea";
import { CHECKLIST_ITEM_MAX } from "@/lib/checklists";
import styles from "./ItemForm.module.css";

// Campo de um item, para adicionar ou editar no lugar. Enter envia e Esc cancela.
// onSubmit(texto) devolve o resultado da action. Se falhar, o texto continua aqui.
// data-local-escape: avisa a janela do card que este Esc não é para fechá-la.
export default function ItemForm({ label, initial = "", submitLabel, onSubmit, onCancel }) {
  const [content, setContent] = useState(initial);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const errorId = useId();
  const fieldRef = useRef(null);
  const formRef = useRef(null);

  // O campo só aparece porque a pessoa pediu: o cursor vai direto para ele, no fim do texto.
  useEffect(() => {
    const field = fieldRef.current;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, []);

  // Ao abrir e depois de cada envio: o item novo empurra o campo para baixo, e os botões
  // sairiam da parte visível.
  useEffect(() => {
    if (!pending) formRef.current.scrollIntoView({ block: "nearest" });
  }, [pending]);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const text = content.trim();
    if (!text) {
      setError("Digite o texto do item");
      fieldRef.current.focus();
      return;
    }

    setPending(true);
    setError(null);
    const result = await onSubmit(text);
    setPending(false);
    if (result.ok) setContent("");
    else setError(result.error);
    // Clicar no botão tira o cursor do campo. Quem está adicionando segue para o próximo.
    fieldRef.current?.focus();
  }

  function handleKeyDown(event) {
    // isComposing: Enter que só confirma um acento ou sugestão do teclado não envia.
    if (event.key === "Enter" && !event.nativeEvent.isComposing) submit(event);
    if (event.key === "Escape" && !pending) onCancel();
  }

  return (
    <form ref={formRef} className={styles.form} onSubmit={submit} data-local-escape noValidate>
      <TextArea
        ref={fieldRef}
        label={label}
        placeholder="Ex: Testar no celular"
        rows={1}
        maxLength={CHECKLIST_ITEM_MAX}
        enterKeyHint="done"
        className={styles.field}
        // readOnly, e não disabled: campo desabilitado perderia o cursor durante o envio.
        readOnly={pending}
        aria-invalid={error ? true : undefined}
        describedBy={error ? errorId : undefined}
        value={content}
        onChange={(event) => {
          setContent(event.target.value);
          setError(null);
        }}
        onKeyDown={handleKeyDown}
      />
      <p id={errorId} role="alert" className={styles.error}>
        {error}
      </p>
      <div className={styles.actions}>
        <Button type="submit" variant="secondary" loading={pending}>
          {pending ? "Salvando…" : submitLabel}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
