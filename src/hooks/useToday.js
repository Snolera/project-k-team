"use client";

import { useSyncExternalStore } from "react";
import { localToday } from "@/lib/cards";

// Ao voltar para uma aba deixada aberta de um dia para o outro, o dia é conferido.
function subscribe(onChange) {
  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
}

// Hoje, no fuso de quem usa. No servidor devolve null.
// Por quê: o servidor roda em outro fuso (UTC). Se ele calculasse o "Atrasado",
// das 21h à meia-noite no Brasil o card ficaria atrasado um dia antes.
export function useToday() {
  return useSyncExternalStore(subscribe, () => localToday(), () => null);
}
