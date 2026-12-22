import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PasswordField from "./PasswordField";

it("mostra e oculta a senha pelo botão, que diz o que vai fazer", async () => {
  const user = userEvent.setup();
  render(<PasswordField label="Senha" name="password" />);

  const input = screen.getByLabelText("Senha");
  expect(input).toHaveAttribute("type", "password");
  expect(input).toHaveAttribute("autocomplete", "current-password");

  await user.click(screen.getByRole("button", { name: "Mostrar senha" }));
  expect(input).toHaveAttribute("type", "text");

  await user.click(screen.getByRole("button", { name: "Ocultar senha" }));
  expect(input).toHaveAttribute("type", "password");
});

it("liga a mensagem de erro ao campo", () => {
  render(<PasswordField label="Senha" name="password" error="Digite sua senha" />);

  const input = screen.getByLabelText("Senha");
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(input).toHaveAccessibleDescription("Digite sua senha");
});
