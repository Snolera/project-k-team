import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const { default: ContextFilter } = await import("./ContextFilter");

beforeEach(() => {
  push.mockReset();
});

it("mostra Todos e os três contextos, com o atual marcado", () => {
  render(<ContextFilter value="venda" />);

  const group = screen.getByRole("group", { name: "Filtrar por contexto" });
  expect(group).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Venda" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "false");
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
    "Todos",
    "Estudo",
    "Venda",
    "Empresa",
  ]);
});

it("marca Todos quando não há filtro", () => {
  render(<ContextFilter value={null} />);

  expect(screen.getByRole("button", { name: "Todos" })).toHaveAttribute("aria-pressed", "true");
});

it("guarda o filtro na URL, para voltar e compartilhar", async () => {
  const user = userEvent.setup();
  render(<ContextFilter value={null} />);

  await user.click(screen.getByRole("button", { name: "Empresa" }));

  expect(push).toHaveBeenCalledWith("/quadros?contexto=empresa", { scroll: false });
});

it("Todos tira o filtro da URL", async () => {
  const user = userEvent.setup();
  render(<ContextFilter value="estudo" />);

  await user.click(screen.getByRole("button", { name: "Todos" }));

  expect(push).toHaveBeenCalledWith("/quadros", { scroll: false });
});
