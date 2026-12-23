import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";
import { mockCardParts } from "@/test-utils/fakeCardParts";

const createCard = vi.fn();
const updateCard = vi.fn();
vi.mock("@/actions/cards", () => ({
  createCard: (...args) => createCard(...args),
  updateCard: (...args) => updateCard(...args),
}));
vi.mock("@/actions/columns", () => ({}));
vi.mock("next/navigation", async (original) => ({
  ...(await original()),
  useSearchParams: (await import("@/test-utils/fakeSearchParams")).useSearchParams,
}));

const { default: Board } = await import("@/components/kanban/Board/Board");

const PIX = {
  id: "k1",
  title: "Pix",
  description: "Tela do Pix",
  priority: "media",
  dueDate: "2026-12-30",
  completedAt: null,
  createdAt: "2026-12-19T15:00:00Z",
  checklistDone: 0,
  checklistTotal: 0,
  imageCount: 0,
};

const board = (firstCards = [PIX]) => ({
  id: "b1",
  name: "Loja",
  context: "venda",
  columns: [
    { id: "c1", name: "Em Produção", totalCards: firstCards.length, cards: firstCards },
    { id: "c2", name: "Banco Dev", totalCards: 0, cards: [] },
  ],
});

const dialog = () => screen.findByRole("dialog");
const title = () => screen.getByLabelText(/^Título/);
const description = () => screen.getByLabelText("Descrição", { selector: "textarea" });
const saveStatus = () => within(screen.getByRole("dialog")).getAllByRole("status")[0];

let user;

beforeEach(() => {
  user = userEvent.setup();
  mockCardParts();
  createCard.mockReset().mockResolvedValue({ ok: true, cardId: "k9" });
  updateCard.mockReset().mockResolvedValue({ ok: true });
  window.history.replaceState(null, "", "/quadros/b1");
});

const openPix = async () => {
  await user.click(screen.getByRole("button", { name: "Pix" }));
  return dialog();
};

it("abre pelo título, põe o card na URL e o Voltar do navegador fecha", async () => {
  render(<Board board={board()} />);
  const modal = await openPix();

  expect(modal).toHaveAccessibleName("Pix");
  expect(window.location.search).toBe("?card=k1");
  expect(title()).toHaveValue("Pix");
  expect(description()).toHaveValue("Tela do Pix");
  expect(description()).toHaveAccessibleDescription("11 de 300 caracteres");
  expect(screen.getByRole("radio", { name: "Média" })).toBeChecked();
  expect(screen.getByLabelText("Prazo")).toHaveValue("2026-12-30");
  expect(screen.getByText("Criado em 19/12/2026")).toBeInTheDocument();

  window.history.back();
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  await waitFor(() => expect(screen.getByRole("button", { name: "Pix" })).toHaveFocus());
  expect(updateCard).not.toHaveBeenCalled();
});

it("recarregar com ?card= mantém o card aberto; fechar limpa a URL", async () => {
  window.history.replaceState(null, "", "/quadros/b1?card=k1");
  render(<Board board={board()} />);
  await dialog();

  await user.click(screen.getByRole("button", { name: "Fechar card" }));

  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(window.location.search).toBe("");
});

it.each([
  ["?card=sumiu", "Card não encontrado"],
  ["?novo=sumiu", "Coluna não encontrada"],
])("explica quando o endereço %s não existe mais", async (query, name) => {
  window.history.replaceState(null, "", `/quadros/b1${query}`);
  render(<Board board={board()} />);

  expect(await screen.findByRole("dialog", { name })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Voltar ao quadro" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

it("salva sozinho só o campo que mudou e mostra a hora", async () => {
  render(<Board board={board()} />);
  await openPix();

  await user.type(title(), " e boleto");
  expect(saveStatus()).toHaveTextContent("Salvando…");

  await waitFor(() => expect(saveStatus()).toHaveTextContent(/^Salvo às \d{2}:\d{2}$/));
  expect(updateCard.mock.calls).toEqual([
    [{ boardId: "b1", cardId: "k1", title: "Pix e boleto" }],
  ]);
});

it("prioridade e prazo são salvos sem esperar", async () => {
  render(<Board board={board()} />);
  await openPix();

  await user.click(screen.getByRole("radio", { name: "Alta" }));
  expect(updateCard).toHaveBeenLastCalledWith({ boardId: "b1", cardId: "k1", priority: "alta" });

  fireEvent.change(screen.getByLabelText("Prazo"), { target: { value: "" } });
  fireEvent.blur(screen.getByLabelText("Prazo"));
  await waitFor(() =>
    expect(updateCard).toHaveBeenLastCalledWith({ boardId: "b1", cardId: "k1", dueDate: "" }),
  );
});

it("título vazio mostra o erro, não é salvo e bloqueia a seta de avançar", async () => {
  render(<Board board={board()} />);
  await openPix();
  const next = screen.getByRole("button", { name: "Ir para Detalhes" });
  expect(next).toBeEnabled();

  await user.clear(title());
  await user.type(title(), "  ");
  await user.tab();

  expect(title()).toHaveAccessibleDescription("Digite o título do card");
  expect(title()).toBeInvalid();
  expect(next).toBeDisabled();
  expect(updateCard).not.toHaveBeenCalled();
});

it("as setas trocam de parte e levam o foco para ela", async () => {
  render(<Board board={board()} />);
  await openPix();

  await user.click(screen.getByRole("button", { name: "Ir para Detalhes" }));
  expect(screen.getByText("2 de 4")).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole("group", { name: "Detalhes" })).toHaveFocus());

  await user.click(screen.getByRole("button", { name: "Voltar para Descrição" }));
  await waitFor(() => expect(screen.getByRole("group", { name: "Descrição" })).toHaveFocus());
});

it("descrição para em 300 caracteres e avisa", async () => {
  render(<Board board={board([{ ...PIX, description: "a".repeat(299) }])} />);
  await openPix();

  await user.type(description(), "bcd");

  expect(description().value).toHaveLength(300);
  expect(description()).toHaveAccessibleDescription(
    "Limite atingido: 300 de 300 caracteres",
  );
});

it("se falhar, mantém o texto, explica e tenta de novo", async () => {
  updateCard.mockRejectedValueOnce(new TypeError("fetch failed"));
  render(<Board board={board()} />);
  await openPix();

  await user.type(title(), "!");
  const message = await within(screen.getByRole("dialog")).findByText(/Confira sua conexão/);
  const alert = message.closest('[role="alert"]');
  expect(saveStatus()).toHaveTextContent("Não salvo");
  expect(title()).toHaveValue("Pix!");

  await user.click(within(alert).getByRole("button", { name: "Tentar de novo" }));
  await waitFor(() => expect(saveStatus()).toHaveTextContent(/^Salvo às/));
  expect(updateCard).toHaveBeenCalledTimes(2);
});

it("fechar antes dos 500ms não perde o texto; se falhar, avisa no quadro e repete", async () => {
  updateCard.mockRejectedValueOnce(new TypeError("fetch failed"));
  render(<Board board={board()} />);
  await openPix();

  await user.click(description());
  await user.keyboard("!{Escape}");

  const retry = await screen.findByRole("button", { name: "Tentar de novo" });
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  expect(screen.getByText(/O card "Pix" não foi salvo/)).toBeInTheDocument();

  await user.click(retry);
  await waitFor(() => expect(updateCard).toHaveBeenCalledTimes(2));
  expect(updateCard).toHaveBeenLastCalledWith({
    boardId: "b1",
    cardId: "k1",
    description: "Tela do Pix!",
  });
});

describe("card novo", () => {
  const openNew = async () => {
    await user.click(screen.getByRole("button", { name: "Adicionar card em Em Produção" }));
    await dialog();
  };

  it("abre vazio, com o cursor no título, e fechar sem título não cria nada", async () => {
    render(<Board board={board()} />);
    await openNew();

    expect(window.location.search).toBe("?novo=c1");
    expect(title()).toHaveFocus();
    expect(saveStatus()).toHaveTextContent("Card novo, ainda não salvo");
    expect(screen.getByRole("radio", { name: "Média" })).toBeChecked();
    expect(screen.getByRole("button", { name: "Ir para Detalhes" })).toBeDisabled();
    expect(screen.queryByText(/Criado em/)).not.toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Adicionar card em Em Produção" })).toHaveFocus(),
    );
    expect(createCard).not.toHaveBeenCalled();
  });

  it("tocar no fundo escuro com título fecha e não perde o que foi digitado", async () => {
    let respond;
    createCard.mockReturnValue(new Promise((resolve) => (respond = resolve)));
    render(<Board board={board()} />);
    await openNew();
    const modal = screen.getByRole("dialog");
    expect(modal).toHaveAttribute("aria-modal", "true");

    await user.keyboard("Boleto");
    await user.click(modal.parentElement);

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(createCard.mock.calls).toEqual([[{ boardId: "b1", columnId: "c1", title: "Boleto" }]]);
    // A resposta que chega depois não reabre a janela.
    respond({ ok: true, cardId: "k9" });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("cria uma vez só, mesmo digitando durante o envio, e continua editando o mesmo card", async () => {
    let respond;
    createCard.mockReturnValue(new Promise((resolve) => (respond = resolve)));
    const { rerender } = render(<Board board={board()} />);
    await openNew();

    await user.keyboard("Bol");
    await waitFor(() => expect(createCard).toHaveBeenCalledTimes(1));
    await user.keyboard("eto");
    respond({ ok: true, cardId: "k9" });

    await waitFor(() => expect(window.location.search).toBe("?card=k9"));
    const created = { ...PIX, id: "k9", title: "Bol", description: "", dueDate: null };
    rerender(<Board board={board([PIX, created])} />);

    // A janela é a mesma: nem o cursor nem o texto digitado se perdem.
    expect(title()).toHaveFocus();
    expect(title()).toHaveValue("Boleto");
    await waitFor(() =>
      expect(updateCard).toHaveBeenCalledWith({ boardId: "b1", cardId: "k9", title: "Boleto" }),
    );
    expect(createCard.mock.calls).toEqual([[{ boardId: "b1", columnId: "c1", title: "Bol" }]]);
    expect(screen.getByRole("button", { name: "Ir para Detalhes" })).toBeEnabled();

    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.getByRole("button", { name: "Bol" })).toHaveFocus());
  });

  it("o que foi preenchido antes do título é salvo depois da criação", async () => {
    render(<Board board={board()} />);
    await openNew();

    await user.click(screen.getByRole("radio", { name: "Alta" }));
    expect(createCard).not.toHaveBeenCalled();
    await user.type(title(), "Boleto");

    await waitFor(() =>
      expect(updateCard).toHaveBeenCalledWith({ boardId: "b1", cardId: "k9", priority: "alta" }),
    );
    expect(createCard).toHaveBeenCalledTimes(1);
  });
});

// Repetir ao sair do campo sumia com o alerta no meio do clique: a janela encolhia
// e o botão "Fechar card" saía de baixo do mouse.
it("depois de uma falha, sair do campo não repete o envio nem some com o alerta", async () => {
  updateCard.mockResolvedValue({ error: "Não foi possível salvar.", canRetry: true });
  render(<Board board={board()} />);
  await openPix();
  await user.type(title(), "!");
  const modal = within(screen.getByRole("dialog"));
  await modal.findByText("Não foi possível salvar.");

  await user.tab();

  expect(modal.getByText("Não foi possível salvar.")).toBeInTheDocument();
  expect(updateCard).toHaveBeenCalledTimes(1);
});
