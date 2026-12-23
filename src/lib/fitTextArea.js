// Altura do campo pelo texto, onde o navegador não tem `field-sizing: content`.
// Vai numa variável, e não em style.height, para o CSS decidir em que largura de tela usar.
export function fitTextArea(field) {
  if (!field || globalThis.CSS?.supports?.("field-sizing", "content")) return;
  // Sem limpar antes, o campo cresceria, mas nunca voltaria a diminuir.
  field.style.removeProperty("--fit-height");
  const borders = field.offsetHeight - field.clientHeight;
  field.style.setProperty("--fit-height", `${field.scrollHeight + borders}px`);
}
