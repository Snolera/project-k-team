"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BOARD_CONTEXT_OPTIONS } from "@/lib/boards";
import styles from "./ContextFilter.module.css";

const OPTIONS = [{ value: null, label: "Todos" }, ...BOARD_CONTEXT_OPTIONS];

function filterUrl(value) {
  return value ? `/quadros?contexto=${value}` : "/quadros";
}

// O filtro vive na URL (?contexto=venda): recarregar, voltar e compartilhar
// mantêm a escolha, e quem filtra é o servidor.
export default function ContextFilter({ value }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  // Por quê: a lista nova leva um instante para chegar do servidor. useOptimistic
  // marca o botão clicado na hora e volta ao valor real quando a navegação termina.
  const [selected, setSelected] = useOptimistic(value);

  function choose(next) {
    startTransition(() => {
      setSelected(next);
      router.push(filterUrl(next), { scroll: false });
    });
  }

  return (
    <div role="group" aria-label="Filtrar por contexto" className={styles.filter}>
      {OPTIONS.map((option) => (
        <button
          key={option.label}
          type="button"
          className={styles.chip}
          aria-pressed={selected === option.value}
          onClick={() => choose(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
