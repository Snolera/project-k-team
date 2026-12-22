import ArchiveView from "@/components/arquivo/ArchiveView/ArchiveView";
import { listArchivedBoards, listArchivedCards } from "@/data/archive";
import { parseArchiveTab } from "@/lib/archive";
import { requireUser } from "@/lib/supabase/auth";
import styles from "../page.module.css";

export const metadata = { title: "Arquivo · K-TEAM" };

export default async function ArquivoPage({ searchParams }) {
  const { supabase } = await requireUser();
  const [{ aba }, cards, boards] = await Promise.all([
    searchParams,
    listArchivedCards(supabase),
    listArchivedBoards(supabase),
  ]);

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Arquivo</h1>
      <ArchiveView lists={{ cards, quadros: boards }} initialTab={parseArchiveTab(aba)} />
    </main>
  );
}
