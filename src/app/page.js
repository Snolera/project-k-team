import { redirect } from "next/navigation";
import { HOME_PATH } from "@/lib/redirect";

// A raiz só encaminha. Sem sessão, o proxy.js manda para o login antes.
export default function Home() {
  redirect(HOME_PATH);
}
