import { Plus_Jakarta_Sans } from "next/font/google";
import MotionProvider from "@/components/MotionProvider/MotionProvider";
import "@/styles/tokens.css";
import "@/styles/globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-jakarta",
});

export const metadata = {
  title: "New-Kanban",
  description: "Kanban pessoal",
  // RNF08: fora dos buscadores.
  robots: { index: false, follow: false },
};

export const viewport = {
  // Metadado não lê variável CSS: mesmo valor de --bg em tokens.css.
  themeColor: "#fffbf8",
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR" className={jakarta.variable}>
      <body>
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
