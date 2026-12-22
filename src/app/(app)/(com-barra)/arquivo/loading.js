import Skeleton from "@/components/ui/Skeleton/Skeleton";
import styles from "../page.module.css";

export default function ArquivoLoading() {
  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Arquivo</h1>
      <p role="status" className="visually-hidden">
        Carregando o arquivo
      </p>
      <div className={styles.skeletonCard} aria-hidden="true">
        {[1, 2, 3].map((item) => (
          <Skeleton key={item} width={`${70 - item * 10}%`} height={20} />
        ))}
      </div>
    </main>
  );
}
