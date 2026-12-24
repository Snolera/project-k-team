import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, vi } from "vitest";
import { formatDateTime } from "@/lib/cards";
import { mockCardParts } from "@/test-utils/fakeCardParts";

const actions = vi.hoisted(() => ({
  createComment: vi.fn(),
  updateComment: vi.fn(),
  deleteComment: vi.fn(),
}));
vi.mock("@/actions/comments", () => actions);
vi.mock("@/actions/attachments", () => ({}));
vi.mock("@/actions/checklists", () => ({}));
vi.mock("@/actions/cards", () => ({}));
vi.mock("@/actions/columns", () => ({}));
vi.mock("next/navigation", async (original) => ({
  ...(await original()),
  useSearchParams: (await import("@/test-utils/fakeSearchParams")).useSearchParams,
}));

const { default: Board } = await import("@/components/kanban/Board/Board");

const REFUSED = { error: "Não foi possível salvar agora. Tente de novo.", canRetry: true };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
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
const cards = [card("k1", "Pix"), card("k2", "Boleto")];
const board = {
  id: "b1",
  name: "Loja",
  context: "venda",
  columns: [{ id: "c1", name: "Em Produção", totalCards: 2, cards }],
};
const NEWER = { id: "m2", body: "Aprovado", createdAt: "2026-12-22T15:00:00Z", edited: true };
const OLDER = { id: "m1", body: "Testei\no Pix", createdAt: "2026-12-21T15:00:00Z", edited: false };
const comments = [NEWER, OLDER];

let user;

beforeEach(() => {
  user = userEvent.setup();
  Object.values(actions).forEach((action) => action.mockReset().mockResolvedValue({ ok: true }));
  actions.createComment.mockResolvedValue({ ok: true, createdAt: "2026-12-22T18:00:00Z" });
  mockCardParts([], { comments });
  window.history.replaceState(null, "", "/quadros/b1");
});

const part = () => within(screen.getByRole("group", { name: "Comentários" }));
const newField = () => part().findByRole("textbox", { name: "Novo comentário" });
const openCard = async (title = "Pix") => {
  await user.click(screen.getByRole("button", { name: title }));
  await newField();
};
const open = async () => {
  render(<Board board={board} />);
  await openCard();
};
const closeCard = async () => {
  await user.click(screen.getByRole("button", { name: "Fechar card" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
};
const action = (name, comment) =>
  part().getByRole("button", { name: `${name} comentário de ${formatDateTime(comment.createdAt)}` });
const rows = () => part().getAllByRole("listitem");

describe("ler", () => {
  it("mostra data, hora e a marca de editado, na ordem do servidor", async () => {
    await open();
    const [first, second] = rows();

    expect(first).toHaveTextContent("Aprovado");
    expect(first).toHaveTextContent(`${formatDateTime(NEWER.createdAt)} (editado)`);
    expect(second).toHaveTextContent(formatDateTime(OLDER.createdAt));
    expect(second).not.toHaveTextContent("editado");
    expect(within(second).getByText(/Testei/).textContent).toBe("Testei\no Pix");
  });

  it("sem comentários, explica para que servem", async () => {
    mockCardParts([]);
    await open();
    expect(part().getByText("Nenhum comentário ainda")).toBeInTheDocument();
  });

  it("se a leitura falhar, explica e tenta de novo", async () => {
    mockCardParts([], { ok: false, status: 500 });
    render(<Board board={board} />);
    await user.click(screen.getByRole("button", { name: "Pix" }));
    await part().findByText(/Não foi possível carregar os comentários/);

    mockCardParts([], { comments });
    await user.click(part().getByRole("button", { name: "Tentar de novo" }));
    expect(await part().findByText("Aprovado")).toBeInTheDocument();
  });
});

describe("escrever", () => {
  it("põe no topo, limpa o campo e leva o foco ao comentário novo", async () => {
    await open();
    await user.type(await newField(), " Um{Enter}dois ");
    expect(actions.createComment).not.toHaveBeenCalled();
    await user.click(part().getByRole("button", { name: "Comentar" }));

    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(rows()[0]).toHaveTextContent("Um dois");
    await waitFor(() => expect(rows()[0]).toHaveFocus());
    expect(await newField()).toHaveValue("");
    expect(actions.createComment).toHaveBeenCalledWith({
      boardId: "b1",
      cardId: "k1",
      commentId: expect.stringMatching(UUID),
      body: "Um\ndois",
    });
  });

  it("vazio não é enviado", async () => {
    await open();
    await user.type(await newField(), "  ");
    await user.click(part().getByRole("button", { name: "Comentar" }));

    expect(part().getByText("Digite o comentário")).toBeInTheDocument();
    expect(await newField()).toHaveFocus();
    expect(actions.createComment).not.toHaveBeenCalled();
  });

  it("falhou: mantém o texto; reenviar depois de reabrir o card usa o mesmo id", async () => {
    actions.createComment.mockResolvedValueOnce(REFUSED);
    await open();
    await user.type(await newField(), "Feito");
    await user.click(part().getByRole("button", { name: "Comentar" }));
    expect(await part().findByText(REFUSED.error)).toBeInTheDocument();

    await closeCard();
    await openCard();
    expect(await newField()).toHaveValue("Feito");
    await user.click(part().getByRole("button", { name: "Comentar" }));
    await waitFor(() => expect(rows()).toHaveLength(3));

    const [first, second] = actions.createComment.mock.calls.map(([input]) => input.commentId);
    expect(second).toBe(first);
  });
});

describe("rascunho", () => {
  it("sobrevive a fechar o card, sem passar para outro", async () => {
    await open();
    await user.type(await newField(), "Pela metade");
    await closeCard();

    await openCard("Boleto");
    expect(await newField()).toHaveValue("");
    await closeCard();

    await openCard();
    expect(await newField()).toHaveValue("Pela metade");
  });

  it("depois de enviado, não volta", async () => {
    await open();
    await user.type(await newField(), "Feito");
    await user.click(part().getByRole("button", { name: "Comentar" }));
    await waitFor(() => expect(rows()).toHaveLength(3));

    await closeCard();
    await openCard();
    expect(await newField()).toHaveValue("");
  });

  it("vale para a edição pela metade; cancelar descarta", async () => {
    await open();
    await user.click(action("Editar", OLDER));
    await user.type(part().getByRole("textbox", { name: "Editar comentário" }), " ok");
    await closeCard();

    await openCard();
    const field = part().getByRole("textbox", { name: "Editar comentário" });
    expect(field).toHaveValue("Testei\no Pix ok");
    await user.click(part().getByRole("button", { name: "Cancelar" }));
    await user.click(action("Editar", OLDER));
    expect(part().getByRole("textbox", { name: "Editar comentário" })).toHaveValue("Testei\no Pix");
  });
});

describe("editar", () => {
  it("salva, marca como editado e devolve o foco ao botão", async () => {
    await open();
    await user.click(action("Editar", OLDER));
    const field = part().getByRole("textbox", { name: "Editar comentário" });
    expect(field).toHaveFocus();
    await user.clear(field);
    await user.type(field, "Refeito");
    await user.click(part().getByRole("button", { name: "Salvar" }));

    expect(await part().findByText("Refeito")).toBeInTheDocument();
    expect(rows()[1]).toHaveTextContent("(editado)");
    expect(action("Editar", OLDER)).toHaveFocus();
    expect(actions.updateComment).toHaveBeenCalledWith({
      cardId: "k1",
      commentId: "m1",
      body: "Refeito",
    });
  });

  it("sem mudança não grava nem marca como editado", async () => {
    await open();
    await user.click(action("Editar", OLDER));
    await user.click(part().getByRole("button", { name: "Salvar" }));

    await waitFor(() => expect(action("Editar", OLDER)).toHaveFocus());
    expect(rows()[1]).not.toHaveTextContent("editado");
    expect(actions.updateComment).not.toHaveBeenCalled();
  });

  it("Esc cancela só a edição: o card continua aberto", async () => {
    await open();
    await user.click(action("Editar", OLDER));
    await user.keyboard(" x{Escape}");

    expect(action("Editar", OLDER)).toHaveFocus();
    expect(screen.getByRole("dialog", { name: "Pix" })).toBeInTheDocument();
    expect(actions.updateComment).not.toHaveBeenCalled();
  });

  it("se falhar, mantém o texto e explica", async () => {
    actions.updateComment.mockResolvedValue(REFUSED);
    await open();
    await user.click(action("Editar", OLDER));
    await user.keyboard(" ok");
    await user.click(part().getByRole("button", { name: "Salvar" }));

    expect(await part().findByText(REFUSED.error)).toBeInTheDocument();
    expect(part().getByRole("textbox", { name: "Editar comentário" })).toHaveValue(
      "Testei\no Pix ok",
    );
  });
});

describe("excluir", () => {
  it("pede confirmação, espera o servidor e passa o foco ao seguinte", async () => {
    actions.deleteComment.mockResolvedValueOnce(REFUSED);
    await open();
    await user.click(action("Excluir", NEWER));
    const confirm = await screen.findByRole("alertdialog", { name: "Excluir comentário?" });
    const button = () => within(confirm).getByRole("button", { name: "Excluir comentário" });

    await user.click(button());
    expect(await within(confirm).findByText(REFUSED.error)).toBeInTheDocument();
    await user.click(button());

    await waitFor(() => expect(rows()).toHaveLength(1));
    await waitFor(() => expect(action("Excluir", OLDER)).toHaveFocus());
    expect(actions.deleteComment).toHaveBeenCalledWith({ cardId: "k1", commentId: "m2" });
  });

  it("cancelar não apaga; excluir o último leva o foco ao campo", async () => {
    await open();
    await user.click(action("Excluir", OLDER));
    await user.click(await screen.findByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(action("Excluir", OLDER)).toHaveFocus());
    expect(actions.deleteComment).not.toHaveBeenCalled();

    await user.click(action("Excluir", OLDER));
    await user.click(await screen.findByRole("button", { name: "Excluir comentário" }));
    await waitFor(() => expect(rows()).toHaveLength(1));
    expect(await newField()).toHaveFocus();
  });
});
