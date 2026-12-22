import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import { ToastProvider, useToast } from "./Toast";

function Trigger({ kind, action }) {
  const showToast = useToast();
  return <button onClick={() => showToast({ kind, message: "Aviso", action })}>Mostrar</button>;
}

function show(kind, action) {
  render(
    <ToastProvider>
      <Trigger kind={kind} action={action} />
    </ToastProvider>,
  );
  fireEvent.click(screen.getByText("Mostrar"));
}

const wait = (ms) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("sucesso some em 6 segundos", () => {
  show("success");
  expect(screen.getByRole("status")).toHaveTextContent("Aviso");

  wait(5999);
  expect(screen.getByText("Aviso")).toBeInTheDocument();
  wait(1);
  expect(screen.queryByText("Aviso")).not.toBeInTheDocument();
});

it("sucesso com ação fica 10 segundos", () => {
  show("success", { label: "Desfazer", onClick: () => {} });

  wait(9999);
  expect(screen.getByRole("button", { name: "Desfazer" })).toBeInTheDocument();
  wait(1);
  expect(screen.queryByText("Aviso")).not.toBeInTheDocument();
});

it("a contagem para enquanto o mouse está no aviso", () => {
  show("success");
  fireEvent.mouseEnter(screen.getByText("Aviso").parentElement);
  wait(20000);
  expect(screen.getByText("Aviso")).toBeInTheDocument();

  fireEvent.mouseLeave(screen.getByText("Aviso").parentElement);
  wait(6000);
  expect(screen.queryByText("Aviso")).not.toBeInTheDocument();
});

it("erro fica até a pessoa fechar", () => {
  show("error");
  wait(60000);
  expect(screen.getByRole("alert")).toHaveTextContent("Aviso");

  fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
  expect(screen.queryByText("Aviso")).not.toBeInTheDocument();
});
