"use client";

import { DropdownMenu } from "radix-ui";
import { ChevronIcon } from "@/components/ui/icons";
import styles from "./CardViewPicker.module.css";

// Botão "Mostrar", a partir de 1024px (HANDOFF 3): cresce para cima e lista as outras
// partes do card. O Radix cuida das setas, do Esc e de devolver o foco ao botão.
// views: [{ step, label, count? }]
export default function CardViewPicker({ views, value, onChange, disabled }) {
  const current = views.find((view) => view.step === value);

  return (
    <div className={styles.picker}>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger
          className={styles.trigger}
          disabled={disabled}
          aria-label={`Mostrar: ${current.label}`}
        >
          <span className={styles.prefix}>Mostrar:</span>
          {current.label}
          <ChevronIcon />
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content side="top" align="start" className={styles.list}>
            {views
              .filter((view) => view !== current)
              .map((view) => (
                <DropdownMenu.Item
                  key={view.step}
                  className={styles.item}
                  onSelect={() => onChange(view.step)}
                >
                  {view.label}
                  {view.count && <span className={styles.count}>{view.count}</span>}
                </DropdownMenu.Item>
              ))}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
    </div>
  );
}
