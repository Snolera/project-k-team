import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";

const renameBoard = vi.fn();
const changeBoardContext = vi.fn();
vi.mock("@/actions/boards", () => ({
  createBoard: vi.fn(),
  renameBoard: (...args) => renameBoard(...args),
  changeBoardContext: (...args) => changeBoardContext(...args),
}));

const { default: BoardMenu } = await import("./BoardMenu");

const BOARD = { id: "b1", name: "Loja", context: "venda" };

beforeEach(() => {
  vi.clearAllMocks();
});

async function openMenu(user) {
  const trigger = screen.getByRole("button", { name: "Menu do quadro Loja" });
  await user.click(trigger);
  return trigger;
}

it("abre pelo teclado e lista Renomear e Mudar contexto", async () => {
  const user = userEvent.setup();
  render(<BoardMenu board={BOARD} />);

  const trigger = screen.getByRole("button", { name: "Menu do quadro Loja" });
  expect(trigger).toHaveAttribute("aria-haspopup", "menu");

  trigger.focus();
  await user.keyboard("{Enter}");

  expect(await screen.findByRole("menuitem", { name: "Renomear" })).toBeInTheDocument();
  expect(screen.getByRole("menuitem", { name: "Mudar contexto" })).toBeInTheDocument();
  expect(trigger).toHaveAttribute("aria-expanded", "true");

  await user.keyboard("{Escape}");
  await waitFor(() => expect(trigger).toHaveFocus());
});

it("Renomear abre o diálogo com o nome atual e fecha depois de salvar", async () => {
  const user = userEvent.setup();
  renameBoard.mockResolvedValue({ ok: true });
  render(<BoardMenu board={BOARD} />);

  const trigger = await openMenu(user);
  await user.click(await screen.findByRole("menuitem", { name: "Renomear" }));

  const dialog = await screen.findByRole("dialog", { name: "Renomear quadro" });
  expect(dialog).toBeInTheDocument();
  expect(screen.getByLabelText("Nome do quadro")).toHaveValue("Loja");

  await user.click(screen.getByRole("button", { name: "Salvar nome" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  await waitFor(() => expect(trigger).toHaveFocus());
});

it("Cancelar fecha o diálogo sem salvar e devolve o foco ao menu do quadro", async () => {
  const user = userEvent.setup();
  render(<BoardMenu board={BOARD} />);

  const trigger = await openMenu(user);
  await user.click(await screen.findByRole("menuitem", { name: "Mudar contexto" }));

  expect(await screen.findByRole("dialog", { name: "Mudar contexto" })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Cancelar" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(changeBoardContext).not.toHaveBeenCalled();
  await waitFor(() => expect(trigger).toHaveFocus());
});
