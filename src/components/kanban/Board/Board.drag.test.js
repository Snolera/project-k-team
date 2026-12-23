import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";

const moveCard = vi.fn();
vi.mock("@/actions/cards", () => ({
  archiveCard: vi.fn(),
  createCard: vi.fn(),
  moveCard: (...args) => moveCard(...args),
  restoreCard: vi.fn(),
  setCardCompleted: vi.fn(),
  updateCard: vi.fn(),
}));
vi.mock("@/actions/columns", () => ({}));
vi.mock("next/navigation", async (original) => ({
  ...(await original()),
  useSearchParams: (await import("@/test-utils/fakeSearchParams")).useSearchParams,
}));

const { default: Board } = await import("./Board");

const card = (id, title) => ({
  id,
  title,
  description: "",
  priority: "media",
  dueDate: null,
  completedAt: null,
  createdAt: "2026-12-19T15:00:00Z",
  checklistDone: 0,
  checklistTotal: 0,
  imageCount: 0,
});

const BOARD = {
  id: "b1",
  name: "Loja",
  context: "venda",
  columns: [
    { id: "c1", name: "Em Produção", totalCards: 2, cards: [card("k1", "Pix"), card("k2", "Boleto")] },
    { id: "c2", name: "Banco Dev", totalCards: 0, cards: [] },
  ],
};

const itemsIn = (name) =>
  within(screen.getByRole("region", { name: new RegExp(`: ${name}$`) }))
    .queryAllByRole("listitem", { hidden: true })
    .map((item) => item.querySelector("h3")?.textContent ?? item.textContent);

let user;

// O dnd-kit só passa a ouvir as teclas um instante depois de o card ser levantado.
async function lift(title) {
  act(() => screen.getByRole("button", { name: title }).focus());
  await user.keyboard(" ");
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  user = userEvent.setup();
  moveCard.mockReset().mockResolvedValue({ ok: true });
  window.history.replaceState(null, "", "/quadros/b1");
  render(<Board board={BOARD} />);
});

it("explica no título como mover pelo teclado", () => {
  expect(screen.getByRole("button", { name: "Pix" })).toHaveAccessibleDescription(
    /Enter abre o card. Para mover, aperte Espaço/,
  );
});

it("Enter abre o card, sem começar um arrasto", async () => {
  act(() => screen.getByRole("button", { name: "Pix" }).focus());
  await user.keyboard("{Enter}");

  expect(await screen.findByRole("dialog")).toBeInTheDocument();
  expect(screen.queryByText(/posição 1 de 2/)).not.toBeInTheDocument();
});

it("move com Espaço e setas, dizendo o lugar em português", async () => {
  await lift("Pix");
  expect(screen.getByText("Card Pix: posição 1 de 2 em Em Produção.")).toBeInTheDocument();

  await user.keyboard("{ArrowDown}");
  expect(screen.getByText("Card Pix: posição 2 de 2 em Em Produção.")).toBeInTheDocument();
  expect(itemsIn("Em Produção")).toEqual(["Pix", "Boleto", "Soltar aqui"]);

  await user.keyboard(" ");
  expect(itemsIn("Em Produção")).toEqual(["Boleto", "Pix"]);
  expect(moveCard).toHaveBeenCalledExactlyOnceWith({
    boardId: "b1",
    cardId: "k1",
    columnId: "c1",
    position: 1,
  });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

it("leva para outra coluna com as setas dos lados", async () => {
  await lift("Pix");
  await user.keyboard("{ArrowRight} ");

  expect(itemsIn("Banco Dev")).toEqual(["Pix"]);
  expect(moveCard).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ columnId: "c2" }));
});

it("Esc cancela e nada é gravado", async () => {
  await lift("Pix");
  await user.keyboard("{ArrowDown}{Escape}");

  expect(screen.getByText("Movimento cancelado. O card voltou ao lugar.")).toBeInTheDocument();
  expect(itemsIn("Em Produção")).toEqual(["Pix", "Boleto"]);
  expect(moveCard).not.toHaveBeenCalled();
});

it("soltar no mesmo lugar não grava", async () => {
  await lift("Pix");
  await user.keyboard("{ArrowDown}{ArrowUp} ");

  expect(screen.getByText("Card Pix solto no mesmo lugar.")).toBeInTheDocument();
  expect(moveCard).not.toHaveBeenCalled();
});

it("se o servidor recusar, o card volta e o aviso permite tentar de novo", async () => {
  moveCard.mockResolvedValueOnce({ error: "Não foi possível salvar.", canRetry: true });
  await lift("Pix");
  await user.keyboard("{ArrowDown} ");

  await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent('"Pix" não foi movido'));
  expect(itemsIn("Em Produção")).toEqual(["Pix", "Boleto"]);

  await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
  await waitFor(() => expect(itemsIn("Em Produção")).toEqual(["Boleto", "Pix"]));
});
