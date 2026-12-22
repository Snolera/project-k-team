import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast/Toast";

const renameBoard = vi.fn();
const changeBoardContext = vi.fn();
const archiveBoard = vi.fn();
const restoreBoard = vi.fn();
vi.mock("@/actions/boards", () => ({
  createBoard: vi.fn(),
  archiveBoard: (...args) => archiveBoard(...args),
  restoreBoard: (...args) => restoreBoard(...args),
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

describe("Arquivar", () => {
  async function archive(user) {
    render(
      <ToastProvider>
        <h1 id="titulo-quadros" tabIndex={-1}>
          Quadros
        </h1>
        <BoardMenu board={BOARD} />
      </ToastProvider>,
    );
    await openMenu(user);
    await user.click(await screen.findByRole("menuitem", { name: "Arquivar" }));
  }

  it("arquiva sem perguntar, foca o título e permite desfazer", async () => {
    const user = userEvent.setup();
    // Como na rede de verdade, a resposta chega depois de o menu fechar.
    archiveBoard.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ ok: true }), 30)),
    );
    restoreBoard.mockResolvedValue({ ok: true });
    await archive(user);

    await waitFor(() => expect(screen.getByText('Quadro "Loja" arquivado.')).toBeInTheDocument());
    expect(archiveBoard).toHaveBeenCalledExactlyOnceWith({ boardId: "b1" });
    expect(screen.getByRole("heading", { name: "Quadros" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(screen.getByText('Quadro "Loja" restaurado.')).toBeInTheDocument());
    expect(restoreBoard).toHaveBeenCalledExactlyOnceWith({ boardId: "b1" });
  });

  it("se falhar, explica e permite tentar de novo", async () => {
    const user = userEvent.setup();
    archiveBoard.mockResolvedValueOnce({ error: "Não foi possível salvar.", canRetry: true });
    archiveBoard.mockResolvedValueOnce({ ok: true });
    await archive(user);

    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("não foi arquivado"));
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(screen.getByText('Quadro "Loja" arquivado.')).toBeInTheDocument());
  });
});
