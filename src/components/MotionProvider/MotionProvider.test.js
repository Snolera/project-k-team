import { render, screen } from "@testing-library/react";
import MotionProvider from "./MotionProvider";

it("mostra o conteúdo do app dentro do provedor de animação", () => {
  render(
    <MotionProvider>
      <button type="button">Entrar</button>
    </MotionProvider>,
  );

  expect(screen.getByRole("button", { name: "Entrar" })).toBeInTheDocument();
});
