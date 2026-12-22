"use client";

import { DropdownMenu } from "radix-ui";
import IconButton from "@/components/ui/IconButton/IconButton";
import { MoreIcon } from "@/components/ui/icons";
import styles from "./Menu.module.css";

// Menu "⋯". O Radix dá aria-haspopup e aria-expanded ao botão, percorre os
// itens com as setas, fecha com Esc e devolve o foco ao botão (HANDOFF 4).
// items: [{ id?, label, onSelect, disabledReason }]
// trigger: outro botão no lugar do ícone. title: texto no topo da lista.
export default function Menu({
  label,
  title,
  items,
  icon = <MoreIcon />,
  trigger,
  triggerRef,
  onCloseAutoFocus,
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        {trigger ?? <IconButton ref={triggerRef} label={label} icon={icon} />}
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className={styles.menu}
          align="end"
          sideOffset={4}
          collisionPadding={8}
          onCloseAutoFocus={onCloseAutoFocus}
        >
          {title && <DropdownMenu.Label className={styles.title}>{title}</DropdownMenu.Label>}
          {items.map((item) => (
            <DropdownMenu.Item
              key={item.id ?? item.label}
              className={styles.item}
              // Por quê: o `disabled` do Radix tira o item do caminho das setas, e
              // quem usa teclado não saberia o motivo. Com aria-disabled ele
              // continua sendo lido, só não faz nada.
              aria-disabled={item.disabledReason ? true : undefined}
              onSelect={
                item.disabledReason ? (event) => event.preventDefault() : () => item.onSelect()
              }
            >
              <span className={styles.text}>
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
