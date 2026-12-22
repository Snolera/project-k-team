import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import QuadrosError from "./error";

it("explica a falha sem detalhe técnico e tenta de novo", async () => {
  const user = userEvent.setup();
  const retry = vi.fn();
  render(<QuadrosError error={new Error("PGRST000 detalhe interno")} retry={retry} />);

  const alert = screen.getByRole("alert");
  expect(alert).toHaveTextContent("Não foi possível carregar os quadros.");
  expect(alert).not.toHaveTextContent("PGRST000");

  await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
  expect(retry).toHaveBeenCalledTimes(1);
});
