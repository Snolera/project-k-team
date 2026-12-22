import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";
import { ToastProvider } from "@/components/ui/Toast/Toast";

const actions = {
  restoreCard: vi.fn(),
  deleteCard: vi.fn(),
  restoreBoard: vi.fn(),
  deleteBoard: vi.fn(),
};
vi.mock("@/actions/cards", () => ({
  restoreCard: (...args) => actions.restoreCard(...args),
  deleteCard: (...args) => actions.deleteCard(...args),
}));
vi.mock("@/actions/boards", () => ({
  restoreBoard: (...args) => actions.restoreBoard(...args),
  deleteBoard: (...args) => actions.deleteBoard(...args),
}));

const { default: ArchiveView } = await import("./ArchiveView");

const REFUSED = { error: "Não foi possível salvar agora. Tente de novo.", canRetry: true };
const card = (id, title, boardArchived = false) => ({
  id,
  title,
  archivedAt: "2026-12-22T15:00:00Z",
  boardId: "b1",
  boardName: "Loja",
  boardArchived,
  columnName: "Em Produção",
});
const BOARD = {
  id: "b2",
  name: "Curso",
  context: "estudo",
  archivedAt: "2026-12-20T15:00:00Z",
  cardCount: 3,
};
const LISTS = {
  cards: { items: [card("k1", "Pix"), card("k2", "Aula", true)], total: 2 },
  quadros: { items: [BOARD], total: 1 },
};
const EMPTY = { items: [], total: 0 };

let user;

beforeEach(() => {
  user = userEvent.setup();
  Object.values(actions).forEach((action) => action.mockReset().mockResolvedValue({ ok: true }));
  window.history.replaceState(null, "", "/arquivo");
});

function show(lists = LISTS, initialTab = "cards") {
  return render(
    <ToastProvider>
      <ArchiveView lists={lists} initialTab={initialTab} />
    </ToastProvider>,
  );
}

const button = (name) => screen.getByRole("button", { name });
const askDelete = async (name) => {
  await user.click(button(name));
  return within(await screen.findByRole("alertdialog"));
};

it("mostra nome, origem e data de cada card", () => {
  show();

  const [first] = screen.getAllByRole("listitem");
  expect(first).toHaveTextContent("Pix");
  expect(first).toHaveTextContent("Quadro Loja, coluna Em Produção");
  expect(first).toHaveTextContent("Arquivado em 22/12/2026");
  expect(screen.getByRole("tab", { name: "Cards 2 itens" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
});

it("troca de aba pelo teclado e guarda a escolha na URL", async () => {
  show();

  await user.click(screen.getByRole("tab", { name: /Cards/ }));
  await user.keyboard("{ArrowRight}");

  expect(window.location.search).toBe("?aba=quadros");
  expect(screen.getByRole("listitem")).toHaveTextContent("Curso");
  expect(screen.getByRole("listitem")).toHaveTextContent("Estudo, 3 cards");
});

it("restaura, tira da lista, avisa e devolve o foco à aba", async () => {
  show();

  await user.click(button("Restaurar card Pix"));

  expect(actions.restoreCard).toHaveBeenCalledWith({ boardId: "b1", cardId: "k1" });
  await waitFor(() => expect(screen.getByText('Card "Pix" restaurado.')).toBeInTheDocument());
  expect(screen.queryByRole("heading", { name: "Pix" })).not.toBeInTheDocument();
  expect(screen.getByRole("tab", { name: "Cards 1 item" })).toHaveFocus();
});

it("card de quadro arquivado explica por que não dá para restaurar", () => {
  show();

  expect(button("Restaurar card Aula")).toBeDisabled();
  expect(screen.getByText(/Restaure o quadro primeiro/)).toBeInTheDocument();
  expect(button("Apagar de vez card Aula")).toBeEnabled();
});

it("se restaurar falhar, o item fica e dá para tentar de novo", async () => {
  actions.restoreCard.mockResolvedValueOnce(REFUSED);
  show();

  await user.click(button("Restaurar card Pix"));
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("não foi restaurado"));
  expect(screen.getByRole("heading", { name: "Pix" })).toBeInTheDocument();

  await user.click(button("Tentar de novo"));
  await waitFor(() => expect(actions.restoreCard).toHaveBeenCalledTimes(2));
});

it("apagar pede confirmação com o nome e o foco em Cancelar", async () => {
  show();
  const dialog = await askDelete("Apagar de vez card Pix");

  expect(dialog.getByRole("heading", { name: 'Apagar "Pix" de vez?' })).toBeInTheDocument();
  expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(/Não dá para desfazer/);
  expect(dialog.getByRole("button", { name: "Cancelar" })).toHaveFocus();

  await user.keyboard("{Enter}");
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  expect(actions.deleteCard).not.toHaveBeenCalled();
  await waitFor(() => expect(button("Apagar de vez card Pix")).toHaveFocus());
});

it("só tira da lista depois que o servidor confirma, e um clique apaga uma vez", async () => {
  let respond;
  actions.deleteCard.mockReturnValue(new Promise((resolve) => (respond = resolve)));
  show();
  const dialog = await askDelete("Apagar de vez card Pix");

  await user.dblClick(dialog.getByRole("button", { name: "Apagar de vez" }));
  expect(dialog.getByRole("button", { name: "Apagando…" })).toBeDisabled();
  await user.keyboard("{Escape}");
  expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  expect(screen.getByText("Pix")).toBeInTheDocument();

  respond({ ok: true });
  await waitFor(() => expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument());
  expect(screen.getByText('Card "Pix" apagado de vez.')).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: "Pix" })).not.toBeInTheDocument();
  expect(actions.deleteCard).toHaveBeenCalledExactlyOnceWith({ boardId: "b1", cardId: "k1" });
  await waitFor(() => expect(screen.getByRole("tab", { name: "Cards 1 item" })).toHaveFocus());
});

it("se apagar falhar, a confirmação continua aberta com o erro", async () => {
  actions.deleteBoard.mockResolvedValueOnce(REFUSED);
  show(LISTS, "quadros");
  const dialog = await askDelete("Apagar de vez quadro Curso");
  expect(screen.getByRole("alertdialog")).toHaveAccessibleDescription(/os 3 cards dele/);

  await user.click(dialog.getByRole("button", { name: "Apagar de vez" }));
  await waitFor(() => expect(dialog.getByRole("alert")).toHaveTextContent("Não foi possível"));

  await user.click(dialog.getByRole("button", { name: "Apagar de vez" }));
  await waitFor(() => expect(screen.getByText('Quadro "Curso" apagado de vez.')).toBeVisible());
  expect(screen.getByRole("heading", { name: "Nenhum quadro arquivado" })).toBeInTheDocument();
});

it("arquivo vazio explica como arquivar, e a lista longa avisa que há mais", () => {
  const { unmount } = show({ cards: EMPTY, quadros: EMPTY });
  expect(screen.getByRole("heading", { name: "Nenhum card arquivado" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ver quadros" })).toHaveAttribute("href", "/quadros");
  expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
  unmount();

  show({ ...LISTS, cards: { ...LISTS.cards, total: 132 } });
  expect(screen.getByText("Mostrando os 2 mais recentes de 132.")).toBeInTheDocument();
});
