import Reveal from "../Reveal/Reveal";
import shared from "../shared.module.css";
import styles from "./DetailsList.module.css";

export default function DetailsList({ items }) {
  return (
    <Reveal
      id="detalhes"
      className={`${shared.wrap} ${shared.anchor} ${shared.section} ${styles.details}`}
    >
      <h2 className={shared.title}>Feito para não atrapalhar</h2>
      <dl className={styles.list}>
        {items.map(({ term, description }) => (
          <div key={term} className={styles.item}>
            <dt className={styles.term}>{term}</dt>
            <dd className={styles.description}>{description}</dd>
          </div>
        ))}
      </dl>
    </Reveal>
  );
}
