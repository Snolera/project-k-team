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
  "range",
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

// Imita um bucket do Storage em memória. paths: arquivos que já existem.
// Troque `listError` ou `removeError` no teste para simular falha.
export function fakeBucket(paths = []) {
  const bucket = { files: new Set(paths), listError: null, removeError: null };

  bucket.list = vi.fn(async (folder, { limit = 100, offset = 0 } = {}) => {
    if (bucket.listError) return { data: null, error: bucket.listError };
    const prefix = `${folder}/`;
    // Como no serviço real, uma subpasta aparece uma vez só, pelo nome.
    const names = [...bucket.files]
      .filter((path) => path.startsWith(prefix))
      .map((path) => path.slice(prefix.length).split("/")[0]);
    const data = [...new Set(names)].toSorted().map((name) => ({ name }));
    return { data: data.slice(offset, offset + limit), error: null };
  });

  bucket.remove = vi.fn(async (targets) => {
    if (bucket.removeError) return { data: null, error: bucket.removeError };
    const removed = targets.filter((path) => bucket.files.delete(path));
    return { data: removed.map((name) => ({ name })), error: null };
  });

  const urlOf = (path) => (bucket.files.has(path) ? `https://storage.test/${path}` : null);
  bucket.createSignedUrls = vi.fn(async (targets) => ({
    data: targets.map((path) => ({ path, signedUrl: urlOf(path) })),
    error: null,
  }));
  bucket.createSignedUrl = vi.fn(async (path) =>
    urlOf(path)
      ? { data: { signedUrl: urlOf(path) }, error: null }
      : { data: null, error: { code: "NoSuchKey" } },
  );
  bucket.info = vi.fn(async () => ({ data: { size: bucket.size }, error: null }));
  bucket.size = 1000;

  return bucket;
}
