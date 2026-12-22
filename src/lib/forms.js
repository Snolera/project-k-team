// Lê campos de texto do formulário. Campo ausente ou arquivo vira "", para o
// Zod responder com a mensagem do campo em vez de um erro de tipo.
export function readFields(formData, keys) {
  return Object.fromEntries(
    keys.map((key) => {
      const value = formData.get(key);
      return [key, typeof value === "string" ? value : ""];
    }),
  );
}
