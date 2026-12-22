"use client";

import { useSyncExternalStore } from "react";
import { formatDate } from "@/lib/cards";

const subscribe = () => () => {};

// Por quê: o servidor roda em UTC. Um card arquivado às 22h no Brasil apareceria com a
// data do dia seguinte. A data só entra no navegador, no fuso de quem usa.
export default function ArchivedDate({ value }) {
  const date = useSyncExternalStore(
    subscribe,
    () => formatDate(value),
    () => null,
  );
  return (
    <>
      Arquivado em <time dateTime={value}>{date}</time>
    </>
  );
}
