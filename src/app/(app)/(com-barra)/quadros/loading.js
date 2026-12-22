import Skeleton from "@/components/ui/Skeleton/Skeleton";
import styles from "../page.module.css";

// Aparece enquanto a página busca os quadros (Next envolve a página num Suspense).
export default function QuadrosLoading() {
  return (
    <main className={styles.page}>
      <div className={styles.head}>
        <h1 className={styles.title}>Quadros</h1>
      </div>
      <p role="status" className="visually-hidden">
        Carregando quadros
      </p>
      <ul className={styles.skeletonList} aria-hidden="true">
        {[1, 2, 3].map((item) => (
          <li key={item} className={styles.skeletonCard}>
            <Skeleton width="60%" height={20} />
            <Skeleton width="40%" height={16} />
          </li>
        ))}
      </ul>
    </main>
  );
}
