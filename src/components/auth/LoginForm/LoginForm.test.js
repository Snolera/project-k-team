import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, vi } from "vitest";

const signIn = vi.fn();
vi.mock("@/actions/auth", () => ({ signIn: (...args) => signIn(...args) }));

const { default: LoginForm } = await import("./LoginForm");

beforeEach(() => {
  signIn.mockReset();
});

async function fillAndSubmit(user, { email = "ana@exemplo.com", password = "segredo" } = {}) {
  await user.type(screen.getByLabelText("E-mail"), email);
  await user.type(screen.getByLabelText("Senha"), password);
  await user.click(screen.getByRole("button", { name: "Entrar" }));
}

it("tem rótulos visíveis e os exemplos do HANDOFF", () => {
  render(<LoginForm next="/quadros" />);

  expect(screen.getByLabelText("E-mail")).toHaveAttribute("placeholder", "Ex: ana@exemplo.com");
  expect(screen.getByLabelText("Senha")).toHaveAttribute("placeholder", "Digite sua senha");
  expect(screen.getByLabelText("E-mail")).toHaveAttribute("autocomplete", "username");
});

it("envia e-mail, senha e a página de volta", async () => {
  const user = userEvent.setup();
  signIn.mockResolvedValue({});
  render(<LoginForm next="/quadros/1" />);

  await fillAndSubmit(user);

  const data = signIn.mock.calls[0][1];
  expect(data.get("email")).toBe("ana@exemplo.com");
  expect(data.get("password")).toBe("segredo");
  expect(data.get("next")).toBe("/quadros/1");
});

it("anuncia o erro do servidor e mantém o e-mail digitado", async () => {
  const user = userEvent.setup();
  signIn.mockResolvedValue({ error: "E-mail ou senha incorretos", email: "ana@exemplo.com" });
  render(<LoginForm next="/quadros" />);

  await fillAndSubmit(user);

  expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha incorretos");
  expect(screen.getByLabelText("E-mail")).toHaveValue("ana@exemplo.com");
});

it("mostra o erro ao lado do campo", async () => {
  const user = userEvent.setup();
  signIn.mockResolvedValue({
    fieldErrors: { email: ["Digite um e-mail válido, como ana@exemplo.com"] },
    email: "ana@",
  });
  render(<LoginForm next="/quadros" />);

  await fillAndSubmit(user, { email: "ana@" });

  const email = await screen.findByLabelText("E-mail");
  expect(email).toHaveAttribute("aria-invalid", "true");
  expect(email).toHaveAccessibleDescription("Digite um e-mail válido, como ana@exemplo.com");
});

it("bloqueia o botão enquanto envia, para não entrar duas vezes", async () => {
  const user = userEvent.setup();
  let finish;
  signIn.mockImplementation(() => new Promise((resolve) => (finish = resolve)));
  render(<LoginForm next="/quadros" />);

  await fillAndSubmit(user);

  const button = await screen.findByRole("button", { name: "Entrando…" });
  expect(button).toBeDisabled();
  expect(button).toHaveAttribute("aria-busy", "true");

  // Termina o envio e espera a tela voltar ao normal antes de encerrar o teste.
  finish({});
  expect(await screen.findByRole("button", { name: "Entrar" })).toBeEnabled();
});
