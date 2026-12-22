"use client";

import { useEffect, useId, useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import TextArea from "@/components/ui/TextArea/TextArea";
import { bulkItemsError, parseBulkItems } from "@/lib/bulkItems";
import formStyles from "../ItemForm/ItemForm.module.css";
import styles from "./BulkItemsForm.module.css";

function submitText(count) {
  if (count === 0) return "Adicionar itens";
  return count === 1 ? "Adicionar 1 item" : `Adicionar ${count} itens`;
}

// "Item em massa": cada linha vira um item. onSubmit(itens, texto) devolve o resultado da
// action. Se falhar, o texto continua aqui. Se der certo, quem abriu fecha o formulário.
export default function BulkItemsForm({ onSubmit, onCancel }) {
  const [text, setText] = useState("");
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const hintId = useId();
  const errorId = useId();
  const fieldRef = useRef(null);
  const formRef = useRef(null);
  const items = parseBulkItems(text);

  useEffect(() => {
    fieldRef.current.focus({ preventScroll: true });
    formRef.current.scrollIntoView({ block: "nearest" });
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const problem = bulkItemsError(items);
    if (problem) {
      setError(problem);
      fieldRef.current.focus();
      return;
    }

    setPending(true);
    setError(null);
    const result = await onSubmit(items, text);
    if (result.ok) return;
    setPending(false);
    setError(result.error);
    fieldRef.current?.focus();
  }

  return (
    <form
      ref={formRef}
      className={formStyles.form}
      onSubmit={submit}
      data-local-escape
      noValidate
    >
      <TextArea
        ref={fieldRef}
        label="Itens em massa"
        placeholder={"Ex: Testar no celular\nRevisar os textos\nAvisar o cliente"}
        rows={8}
        className={styles.field}
        // readOnly, e não disabled: campo desabilitado perderia o cursor durante o envio.
        readOnly={pending}
        aria-invalid={error ? true : undefined}
        describedBy={error ? `${errorId} ${hintId}` : hintId}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setError(null);
        }}
        onKeyDown={(event) => {
          // Esc só fecha com o campo vazio: um toque sem querer perderia a lista inteira.
          if (event.key === "Escape" && !pending && !text.trim()) onCancel();
        }}
      />
      <p id={hintId} className={styles.hint}>
        Um item por linha. Símbolos no começo da linha, como - # [ ], não aparecem no item. Com
        [x], ele já entra marcado.
      </p>
      <p id={errorId} role="alert" className={formStyles.error}>
        {error}
      </p>
      <div className={formStyles.actions}>
        <Button type="submit" variant="secondary" loading={pending}>
          {pending ? "Salvando…" : submitText(items.length)}
        </Button>
        <Button variant="ghost" disabled={pending} onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
