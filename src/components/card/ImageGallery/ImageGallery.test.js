import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockCardParts } from "@/test-utils/fakeCardParts";

const { uploadImage, deleteAttachment } = vi.hoisted(() => ({
  uploadImage: vi.fn(),
  deleteAttachment: vi.fn(),
}));
vi.mock("@/lib/uploadImage", () => ({ uploadImage }));
vi.mock("@/actions/attachments", () => ({ deleteAttachment }));
vi.mock("@/actions/comments", () => ({}));
vi.mock("@/actions/checklists", () => ({}));
vi.mock("@/actions/cards", () => ({}));
vi.mock("@/actions/columns", () => ({}));
vi.mock("next/navigation", async (original) => ({
  ...(await original()),
  useSearchParams: (await import("@/test-utils/fakeSearchParams")).useSearchParams,
}));

const { default: Board } = await import("@/components/kanban/Board/Board");

const REFUSED = { error: "Não foi possível salvar agora. Tente de novo.", canRetry: true };
const card = {
  id: "k1",
  title: "Pix",
  description: "",
  priority: "media",
  dueDate: null,
  completedAt: null,
  createdAt: "2026-12-19T15:00:00Z",
  checklistDone: 0,
  checklistTotal: 0,
  imageCount: 0,
};
const board = {
  id: "b1",
  name: "Loja",
  context: "venda",
  columns: [{ id: "c1", name: "Em Produção", totalCards: 1, cards: [card] }],
};
const image = (id, url = `https://x.test/${id}`) => ({
  id,
  name: `${id}.png`,
  url,
  createdAt: "2026-12-22T15:00:00Z",
});
const file = (name) => new File(["x"], name, { type: "image/png" });
const sent = { ok: true, url: "https://x.test/nova", createdAt: "2026-12-23T15:00:00Z" };

let user;

beforeEach(() => {
  user = userEvent.setup();
  uploadImage.mockReset().mockResolvedValue(sent);
  deleteAttachment.mockReset().mockResolvedValue({ ok: true });
  mockCardParts([], { images: [image("um"), image("dois")] });
  window.history.replaceState(null, "", "/quadros/b1");
});

const part = () => within(screen.getByRole("group", { name: "Imagens" }));
const input = () => part().findByLabelText("Anexar imagens");
const openCard = async () => {
  await user.click(screen.getByRole("button", { name: "Pix" }));
  return input();
};
const open = async () => {
  render(<Board board={board} />);
  return openCard();
};
const enlarge = (name) => part().queryByRole("button", { name: `Ampliar ${name}` });

describe("enviar", () => {
  it("mostra o aviso de privacidade e envia uma imagem por vez", async () => {
    const pending = [];
    uploadImage.mockImplementation(() => new Promise((resolve) => pending.push(resolve)));
    const field = await open();
    expect(field).toHaveAccessibleDescription(/senhas ou dados de outras pessoas/);

    await user.upload(field, [file("a.png"), file("b.png")]);
    expect(part().getByRole("status")).toHaveTextContent("Enviando 2 imagens…");
    await waitFor(() => expect(uploadImage).toHaveBeenCalledTimes(1));

    pending[0](sent);
    expect(await part().findByRole("button", { name: "Ampliar a.png" })).toBeInTheDocument();
    await waitFor(() => expect(uploadImage).toHaveBeenCalledTimes(2));
    pending[1](sent);
    await waitFor(() =>
      expect(part().getByRole("status")).toHaveTextContent("4 de 20 imagens"),
    );
  });

  it("explica a falha e repete com o mesmo id; as outras seguem", async () => {
    uploadImage.mockResolvedValueOnce(REFUSED);
    const field = await open();
    await user.upload(field, [file("a.png"), file("b.png")]);

    expect(await part().findByText(new RegExp(REFUSED.error))).toBeInTheDocument();
    await waitFor(() => expect(enlarge("b.png")).toBeInTheDocument());
    await user.click(part().getByRole("button", { name: "Tentar de novo: a.png" }));

    await waitFor(() => expect(enlarge("a.png")).toBeInTheDocument());
    const calls = uploadImage.mock.calls.map(([call]) => call.attachmentId);
    expect(calls[2]).toBe(calls[0]);
    expect(part().queryByText(new RegExp(REFUSED.error))).not.toBeInTheDocument();
  });

  it("tipo não aceito não oferece repetir, e o aviso pode ser dispensado", async () => {
    uploadImage.mockResolvedValue({ error: "Este arquivo não é aceito." });
    const field = await open();
    await user.upload(field, file("a.png"));

    await part().findByText(/não é aceito/);
    expect(part().queryByRole("button", { name: /Tentar de novo/ })).not.toBeInTheDocument();
    await user.click(part().getByRole("button", { name: "Dispensar aviso: a.png" }));
    expect(part().queryByText(/não é aceito/)).not.toBeInTheDocument();
    expect(field).toHaveFocus();
  });

  it("respeita o limite de 20 e avisa o que ficou de fora", async () => {
    mockCardParts([], { images: Array.from({ length: 19 }, (_, n) => image(`i${n}`)) });
    const field = await open();
    await user.upload(field, [file("a.png"), file("b.png")]);

    expect(part().getByText(/1 imagem ficou de fora/)).toBeInTheDocument();
    await waitFor(() => expect(enlarge("a.png")).toBeInTheDocument());
    expect(uploadImage).toHaveBeenCalledTimes(1);
    expect(field).toBeDisabled();
  });

  it("falha com o card fechado: avisa no quadro e continua lá ao reabrir", async () => {
    let finish;
    uploadImage.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
    const field = await open();
    await user.upload(field, file("a.png"));
    await waitFor(() => expect(uploadImage).toHaveBeenCalled());
    await user.click(screen.getByRole("button", { name: "Fechar card" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    finish(REFUSED);
    expect(await screen.findByText(/A imagem "a.png" não foi enviada/)).toBeInTheDocument();
    await openCard();
    expect(part().getByRole("button", { name: "Tentar de novo: a.png" })).toBeInTheDocument();
  });
});

describe("ver", () => {
  it("sem imagens, explica para que servem", async () => {
    mockCardParts([]);
    await open();
    expect(part().getByText("Nenhuma imagem ainda")).toBeInTheDocument();
  });

  it("amplia; Esc fecha só a imagem e devolve o foco", async () => {
    await open();
    await user.click(enlarge("um.png"));
    const box = await screen.findByRole("dialog", { name: "um.png" });
    expect(within(box).getByRole("img", { name: "um.png" })).toHaveAttribute(
      "src",
      "https://x.test/um",
    );

    await user.keyboard("{Escape}");
    await waitFor(() => expect(enlarge("um.png")).toHaveFocus());
    expect(screen.getByRole("dialog", { name: "Pix" })).toBeInTheDocument();
  });

  it("link vencido: busca outro uma vez; se não resolver, oferece carregar de novo", async () => {
    await open();
    const fetchMock = mockCardParts([], { images: [image("um", "https://x.test/novo"), image("dois")] });
    const thumb = () => within(enlarge("um.png")).getByRole("img");
    fireEvent.error(thumb());
    await waitFor(() => expect(enlarge("um.png")).toBeInTheDocument());
    expect(thumb()).toHaveAttribute("src", "https://x.test/novo");

    fireEvent.error(thumb());
    const again = await part().findByRole("button", { name: "Carregar de novo: um.png" });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    mockCardParts([], { ok: false, status: 500 });
    await user.click(again);
    expect(await part().findByText(/Não foi possível carregar as imagens/)).toBeInTheDocument();
  });
});

describe("excluir", () => {
  it("pede confirmação, espera o servidor e passa o foco à seguinte", async () => {
    deleteAttachment.mockResolvedValueOnce(REFUSED);
    await open();
    await user.click(part().getByRole("button", { name: "Excluir imagem um.png" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Excluir imagem?" });
    const button = () => within(confirm).getByRole("button", { name: "Excluir imagem" });

    await user.click(button());
    expect(await within(confirm).findByText(REFUSED.error)).toBeInTheDocument();
    await user.click(button());

    await waitFor(() => expect(enlarge("um.png")).not.toBeInTheDocument());
    await waitFor(() =>
      expect(part().getByRole("button", { name: "Excluir imagem dois.png" })).toHaveFocus(),
    );
    expect(deleteAttachment).toHaveBeenCalledWith({
      boardId: "b1",
      cardId: "k1",
      attachmentId: "um",
    });
  });
});
