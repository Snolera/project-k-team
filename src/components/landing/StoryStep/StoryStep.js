import Screenshot from "../Screenshot/Screenshot";
import styles from "./StoryStep.module.css";

export default function StoryStep({ title, text, image }) {
  return (
    <li className={styles.step}>
      <div className={styles.text}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.description}>{text}</p>
      </div>
      <Screenshot {...image} />
    </li>
  );
}
