import { notFound } from "next/navigation";
import Board from "@/components/kanban/Board/Board";
import { getBoard } from "@/data/boards";
import { requireUser } from "@/lib/supabase/auth";
import { parseBoardId } from "@/validators/boards";

export const metadata = { title: "Quadro · New-Kanban" };

export default async function QuadroPage({ params }) {
  const { supabase } = await requireUser();
  const boardId = parseBoardId((await params).quadroId);
  const board = boardId && (await getBoard(supabase, boardId));

  if (!board) notFound();

  // key: trocar de quadro recomeça a tela, sem herdar a aba do quadro anterior.
  return <Board key={board.id} board={board} />;
}
