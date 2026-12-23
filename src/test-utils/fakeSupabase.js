import { vi } from "vitest";

const CHAIN_METHODS = [
  "select",
  "insert",
  "update",
  "delete",
  "eq",
  "neq",
  "is",
  "not",
  "in",
  "order",
  "limit",
  "maybeSingle",
];

// Imita o construtor de consultas do supabase-js: cada filtro devolve a própria
// consulta, e o `await` entrega `result`. Troque `query.result` no teste.
export function fakeQuery(result) {
  const query = { result };
  CHAIN_METHODS.forEach((method) => {
    query[method] = vi.fn(() => query);
  });
  query.then = (resolve, reject) => Promise.resolve(query.result).then(resolve, reject);
  return query;
}
