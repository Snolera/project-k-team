"use client";

import { useEffect, useId, useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import TextArea from "@/components/ui/TextArea/TextArea";
import { COMMENT_MAX } from "@/lib/comments";
import CharCounter from "../CharCounter/CharCounter";
import styles from "./CommentForm.module.css";

// O contador só ajuda perto do limite: antes disso, seria ruído.
const COUNTER_FROM = COMMENT_MAX - 500;

// Campo de comentário, para escrever ou editar no lugar. Enter pula linha.
// onChange(texto) guarda o rascunho. onSubmit(texto) devolve o resultado da action: se
// falhar, o texto continua aqui. Com onCancel (edição), Esc cancela.
export default function CommentForm({
  label,
  initial,
  submitLabel,
  pendingLabel,
  onChange,
  onSubmit,
  onCancel,
}) {
  const [body, setBody] = useState(initial);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(false);
  const errorId = useId();
  const counterId = useId();
  const fieldRef = useRef(null);
  const editing = Boolean(onCancel);
  const showCounter = body.length >= COUNTER_FROM;

  // Só na edição: a pessoa pediu este campo. O de comentário novo está sempre na tela, e
  // focar nele abriria o teclado do celular em quem só quer ler.
  useEffect(() => {
    if (!editing) return;
    const field = fieldRef.current;
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }, [editing]);

  function update(text) {
    setBody(text);
    setError(null);
    onChange(text);
  }

  function fail(message) {
    setError(message);
    fieldRef.current?.focus();
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const text = body.trim();
    if (!text) {
      fail("Digite o comentário");
      return;
    }

    setPending(true);
    setError(null);
    const result = await onSubmit(text);
    setPending(false);
    if (result.ok) setBody("");
    else fail(result.error);
  }

  function handleKeyDown(event) {
    if (editing && event.key === "Escape" && !pending) onCancel();
  }

  const describedBy = [error && errorId, showCounter && counterId].filter(Boolean).join(" ");

  return (
    <form
      className={styles.form}
      onSubmit={submit}
      // Avisa a janela do card que este Esc não é para fechá-la.
      data-local-escape={editing || undefined}
      noValidate
    >
      <TextArea
        ref={fieldRef}
        label={label}
        placeholder="Ex: Testei o Pix e o pagamento foi aprovado na hora."
        rows={3}
        maxLength={COMMENT_MAX}
        className={styles.field}
        // readOnly, e não disabled: campo desabilitado perderia o cursor durante o envio.
        readOnly={pending}
        aria-invalid={error ? true : undefined}
        describedBy={describedBy || undefined}
        value={body}
        onChange={(event) => update(event.target.value)}
        onKeyDown={handleKeyDown}
      />
      {showCounter && <CharCounter id={counterId} value={body.length} max={COMMENT_MAX} />}
      <p id={errorId} role="alert" className={styles.error}>
        {error}
      </p>
      <div className={styles.actions}>
        <Button type="submit" variant="secondary" loading={pending}>
          {pending ? pendingLabel : submitLabel}
        </Button>
        {editing && (
          <Button variant="ghost" disabled={pending} onClick={onCancel}>
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
