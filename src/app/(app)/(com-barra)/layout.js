import AppBar from "@/components/AppBar/AppBar";
import { ToastProvider } from "@/components/ui/Toast/Toast";

// Telas com a barra do app: Quadros e Arquivo. O quadro aberto fica fora
// deste grupo porque tem o próprio topo (HANDOFF 1). O nome entre parênteses não
// entra na URL: a lista continua em /quadros.
// O aviso fica aqui para o "Desfazer" continuar na tela ao ir de uma para a outra.
export default function WithBarLayout({ children }) {
  return (
    <ToastProvider>
      <AppBar />
      {children}
    </ToastProvider>
  );
}
