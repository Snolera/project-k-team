import BoardsSection from "@/components/landing/BoardsSection/BoardsSection";
import ClosingSection from "@/components/landing/ClosingSection/ClosingSection";
import DetailsList from "@/components/landing/DetailsList/DetailsList";
import Hero from "@/components/landing/Hero/Hero";
import LandingFooter from "@/components/landing/LandingFooter/LandingFooter";
import LandingHeader from "@/components/landing/LandingHeader/LandingHeader";
import PhoneSection from "@/components/landing/PhoneSection/PhoneSection";
import StorySection from "@/components/landing/StorySection/StorySection";
import { AUTHOR_NAME, SITE_URL } from "@/lib/site";
import styles from "./page.module.css";

const TITLE = "K-TEAM: saiba em que pé está cada projeto";
const DESCRIPTION =
  "Kanban pessoal para organizar estudo, vendas e trabalho. Projeto feito com Next.js, React e CSS Modules.";

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/" },
  // RNF08: a landing é a única página que aparece nos buscadores.
  robots: { index: true, follow: true },
  openGraph: {
    title: "K-TEAM",
    description: "Kanban pessoal para estudo, vendas e trabalho.",
    locale: "pt_BR",
    type: "website",
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

// Dados fixos do próprio código, sem texto de usuário: seguro para o <script>.
const JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "K-TEAM",
  url: SITE_URL,
  description: DESCRIPTION,
  applicationCategory: "ProductivityApplication",
  inLanguage: "pt-BR",
  author: { "@type": "Person", name: AUTHOR_NAME },
});

const DETAILS = [
  {
    term: "Salva sozinho",
    description: "Pare de digitar e o card mostra a hora em que foi salvo.",
  },
  {
    term: "Dá para desfazer",
    description: "Excluiu um item sem querer? O aviso traz o botão Desfazer.",
  },
  {
    term: "Atraso à vista",
    description: "O card avisa quando o prazo passou, com ícone e texto, não só com cor.",
  },
  {
    term: "Funciona pelo teclado",
    description: "Crie, mova e conclua cards sem usar o mouse.",
  },
];

// Página pública de apresentação: não lê sessão nem banco.
export default function LandingPage() {
  return (
    <div className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON_LD }} />
      <a href="#conteudo" className={styles.skip}>
        Pular para o conteúdo
      </a>
      <LandingHeader />
      <main id="conteudo" tabIndex={-1} className={styles.main}>
        <Hero />
        <StorySection />
        <BoardsSection />
        <PhoneSection />
        <DetailsList items={DETAILS} />
        <ClosingSection />
      </main>
      <LandingFooter />
    </div>
  );
}
