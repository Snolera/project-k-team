import { render, screen } from "@testing-library/react";
import { vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/arquivo" }));

const { default: NavLinks } = await import("./NavLinks");

it("leva a Quadros e Arquivo e marca a página atual", () => {
  render(<NavLinks />);

  expect(screen.getByRole("link", { name: "Quadros" })).not.toHaveAttribute("aria-current");
  const current = screen.getByRole("link", { name: "Arquivo" });
  expect(current).toHaveAttribute("aria-current", "page");
  expect(current).toHaveAttribute("href", "/arquivo");
});
