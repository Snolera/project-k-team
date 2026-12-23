"use client";

import IconButton from "@/components/ui/IconButton/IconButton";
import { PauseIcon, PlayIcon } from "@/components/ui/icons";
import { useAutoCarousel } from "@/hooks/useAutoCarousel";
import styles from "./StepsCarousel.module.css";

// No celular, um passo por vez; de 768px para cima, a lista normal, sem controles.
// O último filho precisa ser uma cópia do primeiro (ver useAutoCarousel).
export default function StepsCarousel({ titles, children }) {
  const { active, playing, trackProps, holdProps, goTo, togglePlaying } = useAutoCarousel(
    titles.length,
  );

  return (
    <div>
      <ol className={styles.track} {...trackProps}>
        {children}
      </ol>
      <div className={styles.controls}>
        <div className={styles.dots} {...holdProps}>
          {titles.map((title, index) => (
            <button
              key={title}
              type="button"
              className={styles.dot}
              aria-label={`Passo ${index + 1} de ${titles.length}: ${title}`}
              aria-current={index === active || undefined}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
        <IconButton
          className={styles.toggle}
          label={playing ? "Pausar a troca de passos" : "Retomar a troca de passos"}
          icon={playing ? <PauseIcon /> : <PlayIcon />}
          onClick={togglePlaying}
        />
      </div>
    </div>
  );
}
