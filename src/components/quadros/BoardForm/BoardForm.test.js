import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";

const createBoard = vi.fn();
const renameBoard = vi.fn();
const changeBoardContext = vi.fn();
vi.mock("@/actions/boards", () => ({
  createBoard: (...args) => createBoard(...args),
  renameBoard: (...args) => renameBoard(...args),
  changeBoardContext: (...args) => changeBoardContext(...args),
}));

const { default: BoardForm } = await import("./BoardForm");
const { default: Dialog } = await import("@/components/ui/Dialog/Dialog");

// O formulário sempre vive dentro de um Dialog (o "Cancelar" depende dele).
function renderInDialog(form) {
  return render(
    <Dialog open onOpenChange={() => {}} title="Quadro">
      {form}
    </Dialog>,
  );
}

const BOARD = { id: "b1", name: "Loja", context: "venda" };

beforeEach(() => {
  vi.clearAllMocks();
});

it("cria um quadro com nome e contexto e avisa quem abriu o formulário", async () => {
  const user = userEvent.setup();
  const onSuccess = vi.fn();
  createBoard.mockResolvedValue({ ok: true, boardId: "novo" });
  renderInDialog(<BoardForm mode="create" onSuccess={onSuccess} />);

  expect(screen.getByLabelText("Nome do quadro")).toHaveAttribute("placeholder", "Ex: Loja de cursos");
  await user.type(screen.getByLabelText("Nome do quadro"), "Loja de cursos");
  await user.click(screen.getByRole("radio", { name: "Venda" }));
  await user.click(screen.getByRole("button", { name: "Criar quadro" }));

  const data = createBoard.mock.calls[0][1];
  expect(data.get("name")).toBe("Loja de cursos");
  expect(data.get("context")).toBe("venda");
  expect(onSuccess).toHaveBeenCalledWith({ ok: true, boardId: "novo" });
});

it("mostra os erros ao lado dos campos e mantém o que foi digitado", async () => {
  const user = userEvent.setup();
  const onSuccess = vi.fn();
  createBoard.mockResolvedValue({
    fieldErrors: { context: ["Escolha um contexto"] },
    values: { name: "Loja", context: "" },
  });
  renderInDialog(<BoardForm mode="create" onSuccess={onSuccess} />);

  await user.type(screen.getByLabelText("Nome do quadro"), "Loja");
  await user.click(screen.getByRole("button", { name: "Criar quadro" }));

  const group = await screen.findByRole("group", { name: "Contexto" });
  expect(group).toHaveAccessibleDescription("Escolha um contexto");
  expect(screen.getByLabelText("Nome do quadro")).toHaveValue("Loja");
  expect(onSuccess).not.toHaveBeenCalled();
});

it("anuncia o erro geral do servidor", async () => {
  const user = userEvent.setup();
  createBoard.mockResolvedValue({
    error: "Não foi possível salvar agora. Tente de novo.",
    values: { name: "Loja", context: "venda" },
  });
  renderInDialog(<BoardForm mode="create" onSuccess={vi.fn()} />);

  await user.type(screen.getByLabelText("Nome do quadro"), "Loja");
  await user.click(screen.getByRole("radio", { name: "Venda" }));
  await user.click(screen.getByRole("button", { name: "Criar quadro" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Não foi possível salvar agora. Tente de novo.",
  );
  expect(screen.getByRole("radio", { name: "Venda" })).toBeChecked();
});

it("bloqueia o botão enquanto salva, para não criar dois quadros", async () => {
  const user = userEvent.setup();
  let finish;
  createBoard.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
  renderInDialog(<BoardForm mode="create" onSuccess={vi.fn()} />);

  await user.type(screen.getByLabelText("Nome do quadro"), "Loja");
  await user.click(screen.getByRole("radio", { name: "Estudo" }));
  await user.click(screen.getByRole("button", { name: "Criar quadro" }));

  const button = await screen.findByRole("button", { name: "Salvando…" });
  expect(button).toBeDisabled();

  finish({ ok: true, boardId: "novo" });
  expect(await screen.findByRole("button", { name: "Criar quadro" })).toBeEnabled();
});

it("renomeia: começa com o nome atual, só mostra o nome e envia o id do quadro", async () => {
  const user = userEvent.setup();
  renameBoard.mockResolvedValue({ ok: true });
  renderInDialog(<BoardForm mode="rename" board={BOARD} onSuccess={vi.fn()} />);

  const name = screen.getByLabelText("Nome do quadro");
  expect(name).toHaveValue("Loja");
  expect(screen.queryByRole("group", { name: "Contexto" })).not.toBeInTheDocument();

  await user.clear(name);
  await user.type(name, "Loja nova");
  await user.click(screen.getByRole("button", { name: "Salvar nome" }));

  const data = renameBoard.mock.calls[0][1];
  expect(data.get("boardId")).toBe("b1");
  expect(data.get("name")).toBe("Loja nova");
});

it("muda o contexto: começa com o contexto atual marcado e não mostra o nome", async () => {
  const user = userEvent.setup();
  changeBoardContext.mockResolvedValue({ ok: true });
  renderInDialog(<BoardForm mode="context" board={BOARD} onSuccess={vi.fn()} />);

  expect(screen.getByRole("radio", { name: "Venda" })).toBeChecked();
  expect(screen.queryByLabelText("Nome do quadro")).not.toBeInTheDocument();

  await user.click(screen.getByRole("radio", { name: "Empresa" }));
  await user.click(screen.getByRole("button", { name: "Salvar contexto" }));

  const data = changeBoardContext.mock.calls[0][1];
  expect(data.get("boardId")).toBe("b1");
  expect(data.get("context")).toBe("empresa");
});
