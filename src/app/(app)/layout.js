import AppBar from "@/components/AppBar/AppBar";
import { requireUser } from "@/lib/supabase/auth";

// O layout não roda de novo a cada navegação no navegador, então cada página
// do app também chama requireUser(). Aqui ele protege a primeira carga.
export default async function AppLayout({ children }) {
  await requireUser();

  return (
    <>
      <AppBar />
      {children}
    </>
  );
}
