import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";

const actions = {
  createColumn: vi.fn(),
  renameColumn: vi.fn(),
  moveColumn: vi.fn(),
  deleteColumn: vi.fn(),
};
vi.mock("@/actions/cards", () => ({ createCard: vi.fn(), updateCard: vi.fn() }));
vi.mock("next/navigation", async (original) => ({
  ...(await original()),
  useSearchParams: (await import("@/test-utils/fakeSearchParams")).useSearchParams,
}));
vi.mock("@/actions/columns", () => ({
  createColumn: (...args) => actions.createColumn(...args),
  renameColumn: (...args) => actions.renameColumn(...args),
  moveColumn: (...args) => actions.moveColumn(...args),
  deleteColumn: (...args) => actions.deleteColumn(...args),
}));

const { default: Board } = await import("./Board");

const card = (id, title) => ({
  id,
  title,
  priority: "media",
  dueDate: null,
  completedAt: null,
  checklistDone: 0,
  checklistTotal: 0,
  imageCount: 0,
});

const BOARD = {
  id: "b1",
  name: "Loja de cursos",
  context: "venda",
  columns: [
    { id: "c1", name: "Em Produção", totalCards: 3, cards: [card("k1", "Pix"), card("k2", "Boleto")] },
    { id: "c2", name: "Banco Dev", totalCards: 0, cards: [] },
    { id: "c3", name: "Documentações", totalCards: 0, cards: [] },
  ],
};

beforeEach(() => {
  Object.values(actions).forEach((action) => action.mockReset());
});

// O dnd-kit também cria uma região de status; a do aviso é a última.
const toastStatus = () => screen.getAllByRole("status").at(-1);

async function chooseInMenu(user, columnName, item) {
  await user.click(
    screen.getByRole("button", { name: `Menu da coluna ${columnName}`, hidden: true }),
  );
  await user.click(await screen.findByRole("menuitem", { name: item }));
}

it("mostra o topo, as colunas com contagem e os cards", () => {
  render(<Board board={BOARD} />);

  expect(screen.getByRole("link", { name: "Voltar para os quadros" })).toHaveAttribute(
    "href",
    "/quadros",
  );
  expect(screen.getByRole("heading", { level: 1, name: "Loja de cursos" })).toBeInTheDocument();
  expect(screen.getByText("Venda")).toBeInTheDocument();
  expect(screen.queryByRole("tab")).not.toBeInTheDocument();

  const gallery = screen.getByRole("region", { name: "Colunas do quadro, deslize para o lado" });
  expect(gallery).toHaveAttribute("tabindex", "0");
  const first = within(within(gallery).getByRole("region", { name: "Coluna 1 de 3: Em Produção" }));
  expect(first.getAllByRole("listitem")).toHaveLength(2);
  expect(first.getByRole("heading", { name: "Pix" })).toBeInTheDocument();
  expect(screen.getByRole("region", { name: "Coluna 2 de 3: Banco Dev" })).toHaveTextContent(
    "Nenhum card nesta coluna.",
  );
});

it("o card novo vai para a coluna em que o botão foi tocado", async () => {
  const user = userEvent.setup();
  render(<Board board={BOARD} />);

  await user.click(screen.getByRole("button", { name: "Adicionar card em Documentações" }));
  expect(window.location.search).toBe("?novo=c3");
  window.history.replaceState(null, "", "/quadros/b1");
});

it("sem colunas, explica e oferece adicionar a primeira", () => {
  render(<Board board={{ ...BOARD, columns: [] }} />);

  expect(screen.getByRole("heading", { name: "Nenhuma coluna ainda" })).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: "Adicionar coluna" })).toHaveLength(1);
});

it("adiciona coluna e rola até a nova quando ela chega", async () => {
  const user = userEvent.setup();
  const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
  actions.createColumn.mockResolvedValue({ ok: true, columnId: "c4" });
  const { rerender } = render(<Board board={BOARD} />);

  await user.click(screen.getByRole("button", { name: "Adicionar coluna" }));
  const dialog = within(await screen.findByRole("dialog", { name: "Adicionar coluna" }));
  await user.type(dialog.getByLabelText("Nome da coluna"), "Em revisão");
  await user.click(dialog.getByRole("button", { name: "Adicionar coluna" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

  const data = actions.createColumn.mock.calls[0][1];
  expect(data.get("boardId")).toBe("b1");
  expect(data.get("name")).toBe("Em revisão");

  scroll.mockClear();
  const created = { id: "c4", name: "Em revisão", totalCards: 0, cards: [] };
  rerender(<Board board={{ ...BOARD, columns: [...BOARD.columns, created] }} />);

  expect(scroll.mock.contexts).toEqual([
    screen.getByRole("region", { name: "Coluna 4 de 4: Em revisão" }),
  ]);
  scroll.mockRestore();
});

it("renomeia pelo menu, mostrando o erro do campo e mantendo o texto", async () => {
  const user = userEvent.setup();
  actions.renameColumn.mockResolvedValue({
    fieldErrors: { name: ["Digite o nome da coluna"] },
    values: { name: " " },
  });
  render(<Board board={BOARD} />);

  await chooseInMenu(user, "Em Produção", "Renomear");
  const input = await screen.findByLabelText("Nome da coluna");
  expect(input).toHaveValue("Em Produção");
  await user.click(screen.getByRole("button", { name: "Salvar nome" }));

  await waitFor(() => expect(input).toHaveAccessibleDescription("Digite o nome da coluna"));
  expect(actions.renameColumn.mock.calls[0][1].get("columnId")).toBe("c1");
});

it("move a coluna, avisa e devolve o foco ao menu dela", async () => {
  const user = userEvent.setup();
  actions.moveColumn.mockResolvedValue({ ok: true });
  const { rerender } = render(<Board board={BOARD} />);

  await chooseInMenu(user, "Em Produção", "Mover para a direita");

  expect(actions.moveColumn).toHaveBeenCalledWith({
    boardId: "b1",
    columnId: "c1",
    direction: "right",
  });
  await waitFor(() =>
    expect(toastStatus()).toHaveTextContent("Coluna Em Produção movida para a direita."),
  );

  document.activeElement.blur();
  const [first, second, third] = BOARD.columns;
  rerender(<Board board={{ ...BOARD, columns: [second, first, third] }} />);
  expect(screen.getByRole("button", { name: "Menu da coluna Em Produção" })).toHaveFocus();
});

it("explica por que não dá para mover a primeira nem excluir coluna com cards", async () => {
  const user = userEvent.setup();
  render(<Board board={BOARD} />);

  await user.click(screen.getByRole("button", { name: "Menu da coluna Em Produção" }));
  const left = await screen.findByRole("menuitem", { name: /Mover para a esquerda/ });
  const remove = screen.getByRole("menuitem", { name: /Excluir/ });

  expect(left).toHaveAttribute("aria-disabled", "true");
  expect(left).toHaveTextContent("Já é a primeira coluna.");
  expect(remove).toHaveAttribute("aria-disabled", "true");
  expect(remove).toHaveTextContent("Esta tem 3 cards, contando 1 no arquivo.");

  // O item bloqueado continua alcançável pelo teclado, mas não age.
  await user.keyboard("{End}");
  expect(remove).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(actions.deleteColumn).not.toHaveBeenCalled();
});

it("exclui coluna vazia, avisa e leva o foco ao nome do quadro", async () => {
  const user = userEvent.setup();
  actions.deleteColumn.mockResolvedValue({ ok: true });
  const { rerender } = render(<Board board={BOARD} />);

  await chooseInMenu(user, "Banco Dev", "Excluir");

  expect(actions.deleteColumn).toHaveBeenCalledWith({ boardId: "b1", columnId: "c2" });
  await waitFor(() =>
    expect(toastStatus()).toHaveTextContent("Coluna Banco Dev excluída."),
  );

  rerender(<Board board={{ ...BOARD, columns: [BOARD.columns[0], BOARD.columns[2]] }} />);
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
});

it("sem conexão, mostra o erro e repete a ação em 'Tentar de novo'", async () => {
  const user = userEvent.setup();
  actions.deleteColumn.mockRejectedValueOnce(new TypeError("fetch failed"));
  actions.deleteColumn.mockResolvedValueOnce({ ok: true });
  render(<Board board={BOARD} />);

  await chooseInMenu(user, "Banco Dev", "Excluir");
  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Confira sua conexão"));
  expect(screen.getByRole("alert")).not.toHaveTextContent("fetch failed");

  await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
  await waitFor(() => expect(actions.deleteColumn).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(toastStatus()).toHaveTextContent("excluída"));
});

it("não oferece nova tentativa quando repetir não resolve", async () => {
  const user = userEvent.setup();
  actions.deleteColumn.mockResolvedValue({ error: "Esta coluna tem cards." });
  render(<Board board={BOARD} />);

  await chooseInMenu(user, "Banco Dev", "Excluir");

  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("tem cards"));
  expect(screen.queryByRole("button", { name: "Tentar de novo" })).not.toBeInTheDocument();
});
