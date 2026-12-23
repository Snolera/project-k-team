import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";
import { mockCardParts } from "@/test-utils/fakeCardParts";

const actions = {
  archiveCard: vi.fn(),
  createCard: vi.fn(),
  moveCard: vi.fn(),
  restoreCard: vi.fn(),
  setCardCompleted: vi.fn(),
  updateCard: vi.fn(),
};
vi.mock("@/actions/cards", () => ({
  archiveCard: (...args) => actions.archiveCard(...args),
  createCard: (...args) => actions.createCard(...args),
  moveCard: (...args) => actions.moveCard(...args),
  restoreCard: (...args) => actions.restoreCard(...args),
  setCardCompleted: (...args) => actions.setCardCompleted(...args),
  updateCard: (...args) => actions.updateCard(...args),
}));
vi.mock("@/actions/columns", () => ({}));
vi.mock("next/navigation", async (original) => ({
  ...(await original()),
  useSearchParams: (await import("@/test-utils/fakeSearchParams")).useSearchParams,
}));

const { default: Board } = await import("./Board");

const REFUSED = { error: "Não foi possível salvar agora. Tente de novo.", canRetry: true };

const card = (id, title, fields) => ({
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
  ...fields,
});
const PIX = card("k1", "Pix");
const BOLETO = card("k2", "Boleto");

const board = (first = [PIX, BOLETO], second = []) => ({
  id: "b1",
  name: "Loja",
  context: "venda",
  columns: [
    { id: "c1", name: "Em Produção", totalCards: first.length, cards: first },
    { id: "c2", name: "Banco Dev", totalCards: second.length, cards: second },
  ],
});

// Resposta que só chega quando o teste mandar.
function deferred(action) {
  let respond;
  action.mockReturnValueOnce(new Promise((resolve) => (respond = resolve)));
  return (result) => respond(result);
}

// hidden: com um card aberto, o quadro fica escondido para o leitor de tela.
const column = (name) =>
  within(screen.getByRole("region", { name: new RegExp(`: ${name}$`), hidden: true }));
const titlesIn = (name) =>
  column(name)
    .queryAllByRole("heading", { level: 3, hidden: true })
    .map((heading) => heading.textContent);
const moveButton = (title) =>
  screen.getByRole("button", { name: `Mover card ${title}`, hidden: true });
const modal = () => within(screen.getByRole("dialog"));
const toast = (text) => waitFor(() => expect(screen.getByText(text)).toBeInTheDocument());

let user;

beforeEach(() => {
  mockCardParts();
  user = userEvent.setup();
  Object.values(actions).forEach((action) => action.mockReset().mockResolvedValue({ ok: true }));
  window.history.replaceState(null, "", "/quadros/b1");
});

async function choose(trigger, item) {
  await user.click(trigger);
  await user.click(await screen.findByRole("menuitem", { name: item }));
}

async function openPix() {
  await user.click(screen.getByRole("button", { name: "Pix" }));
  await screen.findByRole("dialog");
}

describe("Mover para", () => {
  it("muda de coluna na hora, avisa ao gravar e leva o foco junto", async () => {
    const respond = deferred(actions.moveCard);
    const { rerender } = render(<Board board={board()} />);

    await choose(moveButton("Pix"), "Banco Dev");

    expect(titlesIn("Em Produção")).toEqual(["Boleto"]);
    expect(titlesIn("Banco Dev")).toEqual(["Pix"]);
    expect(actions.moveCard).toHaveBeenCalledWith({ boardId: "b1", cardId: "k1", columnId: "c2" });
    expect(screen.queryByText(/movido para/)).not.toBeInTheDocument();
    await waitFor(() => expect(moveButton("Pix")).toHaveFocus());

    respond({ ok: true });
    await toast('Card "Pix" movido para Banco Dev.');
    // Gravado, mas os dados novos ainda não chegaram: o card não pode voltar por um instante.
    expect(titlesIn("Banco Dev")).toEqual(["Pix"]);

    rerender(<Board board={board([BOLETO], [PIX])} />);
    expect(titlesIn("Banco Dev")).toEqual(["Pix"]);
    // Depois de confirmada, a mudança não segura mais a tela.
    rerender(<Board board={board()} />);
    expect(titlesIn("Em Produção")).toEqual(["Pix", "Boleto"]);
  });

  it("na galeria, desliza até o card na coluna nova", async () => {
    vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));
    const scroll = vi.spyOn(Element.prototype, "scrollIntoView").mockImplementation(() => {});
    render(<Board board={board()} />);

    await choose(moveButton("Pix"), "Banco Dev");
    await waitFor(() => expect(moveButton("Pix")).toHaveFocus());

    expect(scroll.mock.contexts.at(-1)).toBe(moveButton("Pix").closest("article"));
    scroll.mockRestore();
    vi.stubGlobal("matchMedia", undefined);
  });

  it("desce uma posição", async () => {
    render(<Board board={board()} />);

    await choose(moveButton("Pix"), "Para baixo");

    expect(titlesIn("Em Produção")).toEqual(["Boleto", "Pix"]);
    expect(actions.moveCard).toHaveBeenCalledWith({
      boardId: "b1",
      cardId: "k1",
      columnId: "c1",
      position: 1,
    });
    await toast('Card "Pix" movido para a posição 2 de 2.');
    expect(moveButton("Pix")).toHaveFocus();
  });

  it("explica por que o primeiro não sobe, e a opção não age", async () => {
    render(<Board board={board()} />);

    await user.click(moveButton("Pix"));
    const up = await screen.findByRole("menuitem", { name: /Para cima/ });
    expect(up).toHaveAttribute("aria-disabled", "true");
    expect(up).toHaveTextContent("Já é o primeiro da coluna.");
    expect(screen.queryByRole("menuitem", { name: "Em Produção" })).not.toBeInTheDocument();

    await user.click(up);
    expect(actions.moveCard).not.toHaveBeenCalled();
  });

  it("se o servidor recusar, o card volta marcado e dá para tentar de novo", async () => {
    actions.moveCard.mockResolvedValueOnce(REFUSED);
    render(<Board board={board()} />);

    await choose(moveButton("Pix"), "Banco Dev");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent('"Pix" não foi movido'));

    expect(titlesIn("Em Produção")).toEqual(["Pix", "Boleto"]);
    expect(moveButton("Pix").closest("article")).toHaveClass("returned");
    expect(moveButton("Pix")).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await toast('Card "Pix" movido para Banco Dev.');
    expect(titlesIn("Banco Dev")).toEqual(["Pix"]);
    expect(moveButton("Pix").closest("article")).not.toHaveClass("returned");
  });

  it("mover de novo antes da resposta: a falha da primeira não desfaz a segunda", async () => {
    const respond = deferred(actions.moveCard);
    render(<Board board={board()} />);

    await choose(moveButton("Pix"), "Banco Dev");
    await choose(moveButton("Pix"), "Em Produção");
    respond(REFUSED);

    await toast('Card "Pix" movido para Em Produção.');
    expect(titlesIn("Em Produção")).toEqual(["Boleto", "Pix"]);
    expect(screen.getByRole("alert")).toBeEmptyDOMElement();
  });

  it("o card aberto não tem a opção de mover, e o foco volta para o card ao fechar", async () => {
    render(<Board board={board()} />);
    await openPix();

    expect(modal().queryByRole("button", { name: /mover/i })).not.toBeInTheDocument();
    expect(modal().queryByText(/^Posição/)).not.toBeInTheDocument();

    await user.click(modal().getByRole("button", { name: "Fechar card" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Pix" })).toHaveFocus());
  });
});

describe("Concluir", () => {
  it("marca, mostra a data e desmarca, sem mudar a coluna (RN05)", async () => {
    render(<Board board={board()} />);
    await openPix();

    await user.click(modal().getByRole("button", { name: "Marcar como concluído" }));
    expect(actions.setCardCompleted).toHaveBeenLastCalledWith({
      boardId: "b1",
      cardId: "k1",
      completed: true,
    });
    expect(modal().getByText(/^Concluído em \d{2}\/\d{2}\/\d{4}$/)).toBeInTheDocument();
    expect(titlesIn("Em Produção")).toEqual(["Pix", "Boleto"]);

    await user.click(modal().getByRole("button", { name: "Desmarcar como concluído" }));
    expect(actions.setCardCompleted).toHaveBeenLastCalledWith({
      boardId: "b1",
      cardId: "k1",
      completed: false,
    });
    expect(modal().queryByText(/Concluído em/)).not.toBeInTheDocument();
  });

  it("se falhar, desfaz e mostra o erro dentro do card", async () => {
    actions.setCardCompleted.mockResolvedValueOnce(REFUSED);
    render(<Board board={board()} />);
    await openPix();

    await user.click(modal().getByRole("button", { name: "Marcar como concluído" }));
    const message = await modal().findByText(/O card "Pix" não foi concluído\./);
    const alert = message.closest('[role="alert"]');
    expect(modal().getByRole("button", { name: "Marcar como concluído" })).toBeInTheDocument();

    await user.click(within(alert).getByRole("button", { name: "Tentar de novo" }));
    await waitFor(() => expect(modal().queryByText(/não foi concluído/)).not.toBeInTheDocument());
    expect(modal().getByText(/Concluído em/)).toBeInTheDocument();
  });

  it("card novo: concluir desabilitado, sem mover nem arquivar", async () => {
    render(<Board board={board()} />);
    await user.click(screen.getByRole("button", { name: "Adicionar card em Em Produção" }));
    await screen.findByRole("dialog");

    expect(modal().getByRole("button", { name: "Marcar como concluído" })).toBeDisabled();
    expect(modal().queryByRole("button", { name: "Mover para" })).not.toBeInTheDocument();
    expect(modal().queryByRole("button", { name: "Arquivar card" })).not.toBeInTheDocument();
  });
});

describe("Arquivar", () => {
  const archivePix = () => user.click(modal().getByRole("button", { name: "Arquivar card" }));

  it("fecha o card, tira do quadro, foca a coluna e permite desfazer", async () => {
    const { rerender } = render(<Board board={board()} />);
    await openPix();
    await archivePix();

    await toast('Card "Pix" arquivado.');
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(titlesIn("Em Produção")).toEqual(["Boleto"]);
    expect(screen.getByRole("heading", { level: 2, name: "Em Produção" })).toHaveFocus();
    expect(actions.archiveCard).toHaveBeenCalledWith({ boardId: "b1", cardId: "k1" });

    rerender(<Board board={board([BOLETO])} />);
    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await toast('Card "Pix" restaurado.');
    expect(actions.restoreCard).toHaveBeenCalledWith({ boardId: "b1", cardId: "k1" });

    rerender(<Board board={board()} />);
    expect(titlesIn("Em Produção")).toEqual(["Pix", "Boleto"]);
    expect(moveButton("Pix")).toHaveFocus();
  });

  it("salva o que foi digitado antes de arquivar", async () => {
    render(<Board board={board()} />);
    await openPix();
    fireEvent.change(modal().getByLabelText(/^Título/), { target: { value: "Pix e boleto" } });
    await archivePix();

    await toast('Card "Pix e boleto" arquivado.');
    expect(actions.updateCard).toHaveBeenCalledWith({
      boardId: "b1",
      cardId: "k1",
      title: "Pix e boleto",
    });
    expect(actions.updateCard.mock.invocationCallOrder[0]).toBeLessThan(
      actions.archiveCard.mock.invocationCallOrder[0],
    );
  });

  it("se o texto não for salvo, não arquiva e mantém o card aberto", async () => {
    actions.updateCard.mockResolvedValue(REFUSED);
    render(<Board board={board()} />);
    await openPix();
    fireEvent.change(modal().getByLabelText(/^Título/), { target: { value: "Pix 2" } });
    await archivePix();

    expect(await modal().findByText(/Não foi possível salvar/)).toBeInTheDocument();
    expect(modal().getByLabelText(/^Título/)).toHaveValue("Pix 2");
    expect(actions.archiveCard).not.toHaveBeenCalled();
  });

  it("se arquivar falhar, o card volta e o aviso permite repetir", async () => {
    actions.archiveCard.mockResolvedValueOnce(REFUSED);
    render(<Board board={board()} />);
    await openPix();
    await archivePix();

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent('"Pix" não foi arquivado'),
    );
    expect(titlesIn("Em Produção")).toEqual(["Pix", "Boleto"]);

    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    await toast('Card "Pix" arquivado.');
    expect(titlesIn("Em Produção")).toEqual(["Boleto"]);
  });

  it("se desfazer falhar, avisa e permite repetir", async () => {
    actions.restoreCard.mockResolvedValueOnce(REFUSED);
    render(<Board board={board()} />);
    await openPix();
    await archivePix();
    await user.click(await screen.findByRole("button", { name: "Desfazer" }));

    await user.click(await screen.findByRole("button", { name: "Tentar de novo" }));
    await toast('Card "Pix" restaurado.');
    expect(actions.restoreCard).toHaveBeenCalledTimes(2);
  });
});
