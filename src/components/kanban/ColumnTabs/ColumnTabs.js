import TabList from "@/components/ui/Tabs/TabList";
import styles from "./ColumnTabs.module.css";

// Abas das colunas, só no celular.
export default function ColumnTabs({ columns }) {
  return (
    <TabList
      label="Colunas"
      className={styles.tabs}
      items={columns.map(({ id, name, cards }) => ({ value: id, label: name, count: cards.length }))}
    />
  );
}
