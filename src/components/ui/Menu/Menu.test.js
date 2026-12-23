import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Menu from "./Menu";

const setup = () => {
  const onSelect = vi.fn();
  render(<Menu label="Opções" items={[{ label: "Renomear", onSelect }]} />);
  return { onSelect, button: screen.getByRole("button", { name: "Opções" }) };
};

it("no toque, encostar o dedo não abre: só o toque completo", async () => {
  const user = userEvent.setup();
  const { onSelect, button } = setup();

  // Começo de um deslize: o navegador cancela o ponteiro e não há clique.
  await user.pointer({ keys: "[TouchA>]", target: button });
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();

  await user.pointer({ keys: "[/TouchA]", target: button });
  await user.pointer({ keys: "[TouchA]", target: await screen.findByRole("menuitem") });
  expect(onSelect).toHaveBeenCalledOnce();
});

it("com mouse e teclado, abre como antes", async () => {
  const user = userEvent.setup();
  const { button } = setup();

  fireEvent.pointerDown(button, { button: 0, pointerType: "mouse" });
  expect(screen.getByRole("menu")).toBeInTheDocument();
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("menu")).not.toBeInTheDocument();

  expect(button).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("menu")).toBeInTheDocument();
});
