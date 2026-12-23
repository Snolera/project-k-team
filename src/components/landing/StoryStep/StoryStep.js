import Reveal from "../Reveal/Reveal";
import Screenshot from "../Screenshot/Screenshot";
import styles from "./StoryStep.module.css";

// `copy`: repetição só visual, para o carrossel do celular dar a volta.
export default function StoryStep({ title, text, image, copy = false }) {
  return (
    <Reveal
      as="li"
      on="wide"
      className={`${styles.step} ${copy ? styles.copy : ""}`}
      aria-hidden={copy || undefined}
    >
      <div className={styles.text}>
        <h3 className={styles.title}>{title}</h3>
        <p className={styles.description}>{text}</p>
      </div>
      <Screenshot {...image} />
    </Reveal>
  );
}
