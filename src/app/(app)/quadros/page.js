import BoardList from "@/components/quadros/BoardList/BoardList";
import ContextFilter from "@/components/quadros/ContextFilter/ContextFilter";
import CreateBoardButton from "@/components/quadros/CreateBoardButton/CreateBoardButton";
import { listBoards } from "@/data/boards";
import { requireUser } from "@/lib/supabase/auth";
import { parseContextFilter } from "@/validators/boards";
import styles from "./page.module.css";

export const metadata = { title: "Quadros · New-Kanban" };

export default async function QuadrosPage({ searchParams }) {
  const { supabase } = await requireUser();
  const { contexto } = await searchParams;
  const context = parseContextFilter(contexto);
  const boards = await listBoards(supabase, { context });

  // Sem nenhum quadro, o filtro não tem o que filtrar: o vazio já diz o que fazer.
  const showFilter = context !== null || boards.length > 0;

  return (
    <main className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>Quadros</h1>
        <CreateBoardButton />
      </div>
      {showFilter && <ContextFilter value={context} />}
      <BoardList boards={boards} context={context} />
    </main>
  );
}
