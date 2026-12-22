import { Tabs } from "radix-ui";
import CountBadge from "../CountBadge/CountBadge";
import styles from "./ColumnTabs.module.css";

// Abas das colunas, só no celular. O Radix cuida das setas, Home e End e liga cada
// aba à sua coluna com aria-controls (HANDOFF 4).
export default function ColumnTabs({ columns }) {
  return (
    <Tabs.List className={styles.tabs} aria-label="Colunas">
      {columns.map((column) => (
        <Tabs.Trigger key={column.id} value={column.id} className={styles.tab}>
          <span className={styles.name}>{column.name}</span>{" "}
          <CountBadge count={column.cards.length} className={styles.count} />
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}
