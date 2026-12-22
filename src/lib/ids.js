// Id (uuid v4) criado no navegador.
// Por quê não só crypto.randomUUID(): ele não existe em página http, como a do
// `npm run dev` aberta no celular pelo IP do computador. getRandomValues existe sempre.
export function createId() {
  if (crypto.randomUUID) return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join(
    "-",
  );
}

// Id para quem pode repetir o envio: o mesmo texto repete o id, e o servidor reconhece o
// que já gravou. Texto diferente é outro pedido. Depois do sucesso, chame reset().
export function createRetryId() {
  let last = null;
  return {
    idFor(text) {
      if (last?.text !== text) last = { text, id: createId() };
      return last.id;
    },
    reset() {
      last = null;
    },
  };
}
