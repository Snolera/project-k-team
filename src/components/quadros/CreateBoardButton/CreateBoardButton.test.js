import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";

const push = vi.fn();
const createBoard = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
vi.mock("@/actions/boards", () => ({
  createBoard: (...args) => createBoard(...args),
  renameBoard: vi.fn(),
  changeBoardContext: vi.fn(),
}));

const { default: CreateBoardButton } = await import("./CreateBoardButton");

it("abre o quadro novo depois de criar", async () => {
  const user = userEvent.setup();
  createBoard.mockResolvedValue({ ok: true, boardId: "novo" });
  render(<CreateBoardButton />);

  await user.click(screen.getByRole("button", { name: "Criar quadro" }));
  await user.type(await screen.findByLabelText("Nome do quadro"), "Loja");
  await user.click(screen.getByRole("radio", { name: "Venda" }));
  await user.click(screen.getByRole("button", { name: "Criar quadro" }));

  await waitFor(() => expect(push).toHaveBeenCalledWith("/quadros/novo"));
});
