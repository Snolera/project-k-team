import Button from "@/components/ui/Button/Button";
import styles from "./PartFailure.module.css";

const MESSAGES = {
  session: (what) => `Sua sessão expirou. Entre de novo para ver ${what}.`,
  notFound: () => "Card não encontrado. Ele pode ter sido arquivado ou apagado.",
  generic: (what) =>
    `Não foi possível carregar ${what}. Confira sua conexão e tente de novo.`,
};

// Falha ao ler as partes do card. what: com o artigo, como "os checklists" ou "as imagens".
export default function PartFailure({ parts, what }) {
  return (
    <div role="alert" className={styles.failure}>
      <p>{MESSAGES[parts.failure](what)}</p>
      {parts.retry && (
        <Button variant="secondary" onClick={parts.retry}>
          Tentar de novo
        </Button>
      )}
    </div>
  );
}
