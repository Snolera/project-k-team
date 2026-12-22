import { expect, it } from "vitest";
import { formatDueDate, isLate, localToday } from "./cards";

it("formata o prazo sem mudar o dia por causa do fuso", () => {
  expect(formatDueDate("2026-01-05")).toBe("05/01/2026");
});

it("dá a data local com zeros à esquerda, mesmo perto da meia-noite", () => {
  expect(localToday(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
});

it("só fica atrasado depois do dia do prazo, e nunca se concluído ou sem prazo", () => {
  const card = { dueDate: "2026-12-31", completedAt: null };
  expect(isLate(card, "2027-01-01")).toBe(true);
  expect(isLate(card, "2026-12-31")).toBe(false);
  expect(isLate(card, null)).toBe(false);
  expect(isLate({ ...card, completedAt: "2027-01-01T00:00:00Z" }, "2027-01-02")).toBe(false);
  expect(isLate({ dueDate: null, completedAt: null }, "2027-01-01")).toBe(false);
});
