"use client";

import { DropdownMenu } from "radix-ui";
import IconButton from "@/components/ui/IconButton/IconButton";
import { MoreIcon } from "@/components/ui/icons";
import styles from "./Menu.module.css";

// Menu "⋯". O Radix dá aria-haspopup e aria-expanded ao botão, percorre os
// itens com as setas, fecha com Esc e devolve o foco ao botão (HANDOFF 4).
// items: [{ label, onSelect, disabledReason }]
export default function Menu({ label, items, triggerRef, onCloseAutoFocus }) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <IconButton ref={triggerRef} label={label} icon={<MoreIcon />} />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={styles.menu}
          align="end"
          sideOffset={4}
          collisionPadding={8}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.label}
              className={styles.item}
              // Por quê: o `disabled` do Radix tira o item do caminho das setas, e
              // quem usa teclado não saberia o motivo. Com aria-disabled ele
              // continua sendo lido, só não faz nada.
              aria-disabled={item.disabledReason ? true : undefined}
              onSelect={
                item.disabledReason ? (event) => event.preventDefault() : () => item.onSelect()
              }
            >
              <span>
                {item.label}
                {item.disabledReason && (
                  <>
                    {" "}
                    <small className={styles.reason}>{item.disabledReason}</small>
                  </>
                )}
              </span>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
