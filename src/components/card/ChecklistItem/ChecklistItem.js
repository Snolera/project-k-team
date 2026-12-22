"use client";

import { useEffect, useRef, useState } from "react";
import Menu from "@/components/ui/Menu/Menu";
import ItemForm from "../ItemForm/ItemForm";
import styles from "./ChecklistItem.module.css";

// takeFocus: o item acabou de voltar pelo "Desfazer".
export default function ChecklistItem({ item, takeFocus, onToggle, onEdit, onDelete }) {
  const [editing, setEditing] = useState(false);
  const menuRef = useRef(null);
  // Ao aparecer ou ao sair da edição, o foco vai para o menu do item (HANDOFF 4).
  const focusMenu = useRef(takeFocus);

  useEffect(() => {
    if (editing || !focusMenu.current) return;
    focusMenu.current = false;
    // Não tira o cursor de quem já começou a digitar em outro campo.
    if (!document.activeElement?.matches("input:not([type=checkbox]), textarea")) {
      menuRef.current?.focus();
    }
  }, [editing]);

  function stopEditing() {
    focusMenu.current = true;
    setEditing(false);
  }

  if (editing) {
    return (
      <li>
        <ItemForm
          label="Editar item"
          initial={item.content}
          submitLabel="Salvar"
          onSubmit={async (content) => {
            const result = content === item.content ? { ok: true } : await onEdit(content);
            if (result.ok) stopEditing();
            return result;
          }}
          onCancel={stopEditing}
        />
      </li>
    );
  }

  return (
    <li className={styles.item} data-item-id={item.id}>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={item.done}
          onChange={(event) => onToggle(event.target.checked)}
        />
        <span>{item.content}</span>
      </label>
      <Menu
        label={`Menu do item: ${item.content}`}
        triggerRef={menuRef}
        items={[
          { label: "Editar", onSelect: () => setEditing(true) },
          { label: "Excluir", onSelect: onDelete },
        ]}
      />
    </li>
  );
}
