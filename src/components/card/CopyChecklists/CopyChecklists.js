"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import { DialogClose } from "@/components/ui/Dialog/Dialog";
import Skeleton from "@/components/ui/Skeleton/Skeleton";
import TextField from "@/components/ui/TextField/TextField";
import { createId } from "@/lib/ids";
import PartFailure from "../PartFailure/PartFailure";
import styles from "./CopyChecklists.module.css";

const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;
const countItems = (count) => plural(count, "item", "itens");

// Sem acento e em minúsculas: "padaria" acha "Padária".
const plain = (text) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

function describeCard({ boardName, archived, checklists }) {
  const items = checklists.reduce((total, { itemCount }) => total + itemCount, 0);
  const amount = `${plural(checklists.length, "checklist", "checklists")}, ${countItems(items)}`;
  return [boardName, archived && "Arquivado", amount].filter(Boolean).join(" · ");
}

// Conteúdo da janela "Copiar de outro card": primeiro o card, depois os checklists dele.
// Quem abriu fecha a janela quando onCopy der certo.
export default function CopyChecklists({ readSources, onCopy }) {
  const [sources, setSources] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [search, setSearch] = useState("");
  const [card, setCard] = useState(null);

  const read = useEffectEvent((signal) => readSources(signal));
  useEffect(() => {
    const controller = new AbortController();
    read(controller.signal).then((result) => {
      if (!controller.signal.aborted) setSources(result);
    });
    return () => controller.abort();
  }, [attempt]);

  function retry() {
    setSources({ status: "loading" });
    setAttempt((count) => count + 1);
  }

  if (card) {
    return <PickChecklists card={card} onBack={() => setCard(null)} onCopy={onCopy} />;
  }

  return (
    <>
      {sources.status === "loading" && (
        <div className={styles.loading}>
          <span className="visually-hidden">Carregando cards</span>
          <Skeleton height={44} />
          <Skeleton height={64} />
          <Skeleton height={64} />
        </div>
      )}
      {sources.status === "error" && (
        <PartFailure
          parts={{ failure: sources.failure, retry: sources.failure === "generic" ? retry : null }}
          what="os cards"
        />
      )}
      {sources.status === "ready" && (
        <PickCard sources={sources} search={search} onSearch={setSearch} onPick={setCard} />
      )}
      <div className={styles.actions}>
        <DialogClose asChild>
          <Button variant="ghost">Cancelar</Button>
        </DialogClose>
      </div>
    </>
  );
}

function PickCard({ sources: { cards, hasMore }, search, onSearch, onPick }) {
  const words = plain(search).split(/\s+/).filter(Boolean);
  const found = cards.filter(({ title, boardName }) => {
    const text = plain(`${title} ${boardName}`);
    return words.every((word) => text.includes(word));
  });

  if (cards.length === 0) {
    return (
      <p className={styles.muted}>
        Nenhum outro card tem checklist ainda. Crie um checklist em um card para poder copiá-lo.
      </p>
    );
  }

  return (
    <>
      <TextField
        label="Buscar card"
        placeholder="Ex: Site da padaria"
        type="search"
        autoComplete="off"
        autoFocus
        value={search}
        onChange={(event) => onSearch(event.target.value)}
      />
      <p role="status" className={found.length > 0 ? "visually-hidden" : styles.muted}>
        {found.length > 0
          ? plural(found.length, "card encontrado", "cards encontrados")
          : "Nenhum card encontrado. Tente outro nome de card ou de quadro."}
      </p>
      {found.length > 0 && (
        <ul className={styles.list}>
          {found.map((card) => (
            <li key={card.id}>
              <button type="button" className={styles.card} onClick={() => onPick(card)}>
                <span className={styles.name}>{card.title}</span>
                <span className={styles.muted}>{describeCard(card)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {hasMore && (
        <p className={styles.muted}>
          A busca vale para os {cards.length} cards mais novos com checklist.
        </p>
      )}
    </>
  );
}

function PickChecklists({ card, onBack, onCopy }) {
  const [chosen, setChosen] = useState(() => card.checklists.map(({ id }) => id));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  // Um id por checklist: "Copiar" de novo depois de perder a resposta não duplica.
  const [copies] = useState(() =>
    card.checklists.map(({ id }) => ({ sourceId: id, checklistId: createId() })),
  );
  const groupRef = useRef(null);

  // O card clicado saiu da tela: sem isto, o foco se perderia.
  useEffect(() => groupRef.current.focus(), []);

  function toggle(id) {
    setError(null);
    setChosen((now) => (now.includes(id) ? now.filter((other) => other !== id) : [...now, id]));
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    if (chosen.length === 0) {
      setError("Escolha pelo menos um checklist");
      return;
    }
    setPending(true);
    setError(null);
    const result = await onCopy(copies.filter(({ sourceId }) => chosen.includes(sourceId)));
    if (result.ok) return;
    setPending(false);
    setError(result.error);
  }

  return (
    <form className={styles.form} onSubmit={submit}>
      <fieldset ref={groupRef} tabIndex={-1} className={styles.group} disabled={pending}>
        <legend className={styles.name}>Checklists de {card.title}</legend>
        {card.checklists.map(({ id, title, itemCount }) => (
          <label key={id} className={styles.option}>
            <input type="checkbox" checked={chosen.includes(id)} onChange={() => toggle(id)} />
            <span className={styles.optionText}>
              {title} <span className={styles.muted}>({countItems(itemCount)})</span>
            </span>
          </label>
        ))}
      </fieldset>
      <p className={styles.muted}>Os itens entram desmarcados. O card de origem não muda.</p>
      <p role="alert" className={styles.error}>
        {error}
      </p>
      <div className={styles.actions}>
        <Button variant="ghost" disabled={pending} onClick={onBack}>
          Escolher outro card
        </Button>
        <Button type="submit" loading={pending}>
          {pending
            ? "Copiando…"
            : chosen.length === 0
              ? "Copiar"
              : `Copiar ${plural(chosen.length, "checklist", "checklists")}`}
        </Button>
      </div>
    </form>
  );
}
