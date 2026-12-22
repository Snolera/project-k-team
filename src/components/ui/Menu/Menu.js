"use client";

import { DropdownMenu } from "radix-ui";
import IconButton from "@/components/ui/IconButton/IconButton";
import { MoreIcon } from "@/components/ui/icons";
import styles from "./Menu.module.css";

// Menu "⋯". O Radix dá aria-haspopup e aria-expanded ao botão, percorre os
// itens com as setas, fecha com Esc e devolve o foco ao botão (HANDOFF 4).
// items: [{ label, onSelect }]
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
            <DropdownMenu.Item key={item.label} className={styles.item} onSelect={item.onSelect}>
              {item.label}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
