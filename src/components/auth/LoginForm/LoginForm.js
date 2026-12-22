"use client";

import { useActionState } from "react";
import { signIn } from "@/actions/auth";
import Button from "@/components/ui/Button/Button";
import PasswordField from "@/components/ui/PasswordField/PasswordField";
import TextField from "@/components/ui/TextField/TextField";
import styles from "./LoginForm.module.css";

const initialState = {};

export default function LoginForm({ next }) {
  // useActionState guarda a resposta da action (erros e e-mail digitado)
  // e diz se o envio está em andamento (pending).
  const [state, formAction, pending] = useActionState(signIn, initialState);

  return (
    // noValidate: as mensagens vêm do servidor, sempre no mesmo formato e em português.
    <form action={formAction} className={styles.form} noValidate>
      {state.error && (
        <div role="alert" className={styles.alert}>
          {state.error}
        </div>
      )}

      <input type="hidden" name="next" value={next} />

      <TextField
        label="E-mail"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="username"
        placeholder="Ex: ana@exemplo.com"
        defaultValue={state.email ?? ""}
        error={state.fieldErrors?.email?.[0]}
      />

      <PasswordField
        label="Senha"
        name="password"
        placeholder="Digite sua senha"
        error={state.fieldErrors?.password?.[0]}
      />

      <Button type="submit" block loading={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
