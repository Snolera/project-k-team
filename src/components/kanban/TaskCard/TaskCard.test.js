import { render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, vi } from "vitest";
import TaskCard from "./TaskCard";

const CARD = {
  id: "k1",
  title: "Método de Pagamento",
  priority: "alta",
  dueDate: "2026-12-21",
  completedAt: null,
  checklistDone: 2,
  checklistTotal: 5,
  imageCount: 1,
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 22, 10));
});

afterEach(() => {
  vi.useRealTimers();
});

it("mostra título, prioridade, prazo, atraso, checklist e imagens", () => {
  render(<TaskCard card={CARD} />);

  expect(screen.getByRole("heading", { name: "Método de Pagamento" })).toBeInTheDocument();
  expect(screen.getByText("Alta")).toBeInTheDocument();
  expect(screen.getByText("21/12/2026")).toHaveAttribute("datetime", "2026-12-21");
  expect(screen.getByText("Atrasado")).toBeInTheDocument();
  expect(screen.getByText("Checklist: 2 de 5")).toBeInTheDocument();
  expect(screen.getByText("1 imagem")).toBeInTheDocument();
});

it("no dia do prazo ainda não está atrasado", () => {
  render(<TaskCard card={{ ...CARD, dueDate: "2026-12-22" }} />);

  expect(screen.queryByText("Atrasado")).not.toBeInTheDocument();
});

it("concluído substitui atrasado", () => {
  render(<TaskCard card={{ ...CARD, completedAt: "2026-12-22T12:00:00Z" }} />);

  expect(screen.getByText("Concluído")).toBeInTheDocument();
  expect(screen.queryByText("Atrasado")).not.toBeInTheDocument();
});

it("sem prazo, checklist nem imagens, mostra só título e prioridade", () => {
  const { container } = render(
    <TaskCard card={{ ...CARD, dueDate: null, checklistDone: 0, checklistTotal: 0, imageCount: 0 }} />,
  );

  expect(container).toHaveTextContent(/^Método de PagamentoPrioridade Alta$/);
});

it("o servidor não decide o atraso, porque está em outro fuso", () => {
  expect(renderToString(<TaskCard card={CARD} />)).not.toContain("Atrasado");
});
