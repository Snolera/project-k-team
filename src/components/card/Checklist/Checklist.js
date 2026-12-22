"use client";

import { useEffect, useId, useRef, useState } from "react";
import Button from "@/components/ui/Button/Button";
import Menu from "@/components/ui/Menu/Menu";
import ProgressBar from "@/components/ui/ProgressBar/ProgressBar";
import { PlusIcon } from "@/components/ui/icons";
import { countDone } from "@/lib/checklists";
import { createRetryId } from "@/lib/ids";
import ChecklistItem from "../ChecklistItem/ChecklistItem";
import ItemForm from "../ItemForm/ItemForm";
import styles from "./Checklist.module.css";

export default function Checklist({ checklist, parts, onRename, onDelete }) {
  const { id, title, items } = checklist;
  const [adding, setAdding] = useState(false);
  const [retryId] = useState(createRetryId);
  const titleId = useId();
  const sectionRef = useRef(null);
  const addRef = useRef(null);
  const openingDialog = useRef(false);
  const focusAdd = useRef(false);
  // Seletor de quem recebe o foco depois de uma exclusão.
  const focusAfterDelete = useRef(null);

  useEffect(() => {
    if (adding || !focusAdd.current) return;
    focusAdd.current = false;
    addRef.current?.focus();
  }, [adding]);

  // Por quê: o item excluído leva embora o botão que tinha o foco. Vai para o menu do
  // seguinte ou, se era o último, para a seção (HANDOFF 4).
  useEffect(() => {
    if (!focusAfterDelete.current) return;
    const { nextId } = focusAfterDelete.current;
    focusAfterDelete.current = null;
    const next = nextId && sectionRef.current.querySelector(`[data-item-id="${nextId}"] button`);
    (next || sectionRef.current).focus();
  }, [items]);

  function removeItem(item, index) {
    focusAfterDelete.current = { nextId: items[index + 1]?.id };
    parts.removeItem(id, item);
  }

  async function addItem(content) {
    const result = await parts.addItem(id, retryId.idFor(content), content);
    if (result.ok) retryId.reset();
    return result;
  }

  // Se o menu abriu uma janela, o foco é dela, e não do botão do menu.
  const opensDialog = (open) => () => {
    openingDialog.current = true;
    open();
  };

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      aria-labelledby={titleId}
      className={styles.checklist}
      data-checklist-id={id}
    >
      <div className={styles.head}>
        <h4 id={titleId} className={styles.title}>
          {title}
        </h4>
        <span className={styles.menu} data-checklist-menu>
          <Menu
            label={`Menu do checklist ${title}`}
            items={[
              { label: "Renomear", onSelect: opensDialog(onRename) },
              { label: "Excluir", onSelect: opensDialog(onDelete) },
            ]}
            onCloseAutoFocus={(event) => {
              if (!openingDialog.current) return;
              openingDialog.current = false;
              event.preventDefault();
            }}
          />
        </span>
      </div>

      {items.length > 0 ? (
        <>
          <ProgressBar
            label={`Progresso de ${title}`}
            value={countDone(items)}
            max={items.length}
          />
          <ul className={styles.items}>
            {items.map((item, index) => (
              <ChecklistItem
                key={item.id}
                item={item}
                takeFocus={parts.restoredId === item.id}
                onToggle={(done) => parts.toggleItem(id, item, done)}
                onEdit={(content) => parts.editItem(id, item.id, content)}
                onDelete={() => removeItem(item, index)}
              />
            ))}
          </ul>
        </>
      ) : (
        !adding && <p className={styles.empty}>Nenhum item ainda.</p>
      )}

      {adding ? (
        <ItemForm
          label="Novo item"
          submitLabel="Adicionar"
          onSubmit={addItem}
          onCancel={() => {
            focusAdd.current = true;
            setAdding(false);
          }}
        />
      ) : (
        <Button
          ref={addRef}
          variant="ghost"
          icon={<PlusIcon />}
          aria-label={`Adicionar item em ${title}`}
          className={styles.add}
          data-add-item
          onClick={() => setAdding(true)}
        >
          Adicionar item
        </Button>
      )}
    </section>
  );
}
