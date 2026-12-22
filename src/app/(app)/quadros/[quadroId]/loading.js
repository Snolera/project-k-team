import Skeleton from "@/components/ui/Skeleton/Skeleton";
import styles from "./loading.module.css";

export default function QuadroLoading() {
  return (
    <main className={styles.screen}>
      <p role="status" className="visually-hidden">
        Carregando cards
      </p>
      <div className={styles.head} aria-hidden="true">
        <Skeleton width={200} height={24} />
      </div>
      <div className={styles.board} aria-hidden="true">
        {[1, 2, 3].map((column) => (
          <div key={column} className={styles.column}>
            <Skeleton width="50%" height={24} />
            <Skeleton height={96} />
            <Skeleton height={96} />
          </div>
        ))}
      </div>
    </main>
  );
}
