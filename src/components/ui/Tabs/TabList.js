import { Tabs } from "radix-ui";
import CountBadge from "@/components/kanban/CountBadge/CountBadge";
import styles from "./TabList.module.css";

// Lista de abas com contagem; fica dentro de um Tabs.Root. O Radix cuida das setas, Home e
// End e liga cada aba ao seu painel com aria-controls (HANDOFF 4).
// items: [{ value, label, count, countLabel? }]
export default function TabList({ label, items, className = "" }) {
  return (
    <Tabs.List className={`${styles.tabs} ${className}`} aria-label={label}>
      {items.map((item) => (
        <Tabs.Trigger key={item.value} value={item.value} className={styles.tab}>
          <span className={styles.name}>{item.label}</span>{" "}
          <CountBadge count={item.count} label={item.countLabel} className={styles.count} />
        </Tabs.Trigger>
      ))}
    </Tabs.List>
  );
}
