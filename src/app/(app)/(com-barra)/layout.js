import AppBar from "@/components/AppBar/AppBar";

// Telas com a barra do app: Quadros e, na F4, Arquivo. O quadro aberto fica fora
// deste grupo porque tem o próprio topo (HANDOFF 1). O nome entre parênteses não
// entra na URL: a lista continua em /quadros.
export default function WithBarLayout({ children }) {
  return (
    <>
      <AppBar />
      {children}
    </>
  );
}
