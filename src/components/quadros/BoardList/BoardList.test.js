import { render, screen, within } from "@testing-library/react";
import { vi } from "vitest";

vi.mock("@/actions/boards", () => ({
  createBoard: vi.fn(),
  renameBoard: vi.fn(),
  changeBoardContext: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const { default: BoardList } = await import("./BoardList");

const BOARDS = [
  { id: "b1", name: "Loja de cursos", context: "venda", cardCount: 3 },
  { id: "b2", name: "Inglês", context: "estudo", cardCount: 1 },
  { id: "b3", name: "Site da empresa", context: "empresa", cardCount: 0 },
];

it("mostra cada quadro com link, contexto, quantidade de cards e menu", () => {
  render(<BoardList boards={BOARDS} context={null} />);

  const items = screen.getAllByRole("listitem");
  expect(items).toHaveLength(3);

  const first = within(items[0]);
  expect(first.getByRole("link", { name: "Loja de cursos" })).toHaveAttribute("href", "/quadros/b1");
  expect(first.getByText("Venda")).toBeInTheDocument();
  expect(first.getByText("3 cards")).toBeInTheDocument();
  expect(first.getByRole("button", { name: "Menu do quadro Loja de cursos" })).toBeInTheDocument();

  expect(within(items[1]).getByText("1 card")).toBeInTheDocument();
  expect(within(items[2]).getByText("Nenhum card")).toBeInTheDocument();
});

it("sem nenhum quadro, explica e oferece criar o primeiro", () => {
  render(<BoardList boards={[]} context={null} />);

  expect(screen.getByRole("heading", { name: "Nenhum quadro ainda" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Criar quadro" })).toBeInTheDocument();
  expect(screen.queryByRole("list")).not.toBeInTheDocument();
});

it("sem resultado no filtro, diz qual contexto e oferece ver todos", () => {
  render(<BoardList boards={[]} context="venda" />);

  expect(screen.getByRole("heading", { name: "Nenhum quadro de Venda" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ver todos os quadros" })).toHaveAttribute(
    "href",
    "/quadros",
  );
});
