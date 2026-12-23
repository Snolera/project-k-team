// O mesmo limite está nas @media de CardModal.module.css.
const SHEET_QUERY = "(max-width: 767.98px)";

// Ref do fundo de um painel preso embaixo. Informa ao CSS quanto da tela está coberto:
// --covered-top e --covered-bottom.
// Por quê: o teclado do celular abre por cima da página, sem mudar o 100dvh. Sem isto, ele
// cobriria o campo em uso e os botões do painel.
export function followKeyboard(node) {
  const viewport = window.visualViewport;
  if (!node || !viewport) return undefined;
  let height = viewport.height;

  function update() {
    // Com zoom de pinça, a parte visível também diminui, mas não há teclado.
    const zoomed = viewport.scale > 1.01;
    const top = zoomed ? 0 : viewport.offsetTop;
    const bottom = zoomed ? 0 : Math.max(0, node.clientHeight - top - viewport.height);
    node.style.setProperty("--covered-top", `${top}px`);
    node.style.setProperty("--covered-bottom", `${bottom}px`);

    const shrank = viewport.height < height;
    height = viewport.height;
    const field = document.activeElement;
    if (shrank && !zoomed && node.contains(field) && window.matchMedia(SHEET_QUERY).matches) {
      field.scrollIntoView({ block: "nearest" });
    }
  }

  update();
  viewport.addEventListener("resize", update);
  viewport.addEventListener("scroll", update);
  return () => {
    viewport.removeEventListener("resize", update);
    viewport.removeEventListener("scroll", update);
  };
}
