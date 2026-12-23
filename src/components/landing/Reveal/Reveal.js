"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./Reveal.module.css";

// Quanto precisa estar visível para aparecer: no celular e de 768px para cima.
const PHONE_RATIO = 0.2;
const WIDE_RATIO = 0.3;
const WIDE_QUERY = "(min-width: 768px)";
// Com o celular deitado, essa parte de uma seção alta pode não caber: metade da tela também vale.
const SCREEN_RATIO = 0.5;

// `on`: em que telas esconder antes de mostrar. O limite de 768px está no CSS.
const HIDDEN = { all: styles.hidden, phone: styles.hiddenPhone, wide: styles.hiddenWide };

const visibleRatio = () =>
  window.matchMedia?.(WIDE_QUERY).matches ? WIDE_RATIO : PHONE_RATIO;

const isEnough = ({ intersectionRatio, intersectionRect, rootBounds }) =>
  intersectionRatio >= visibleRatio() ||
  (rootBounds && intersectionRect.height >= rootBounds.height * SCREEN_RATIO);

// Conteúdo que aparece ao rolar, uma vez só. O HTML chega visível e só é escondido aqui,
// se estiver fora da tela: sem JavaScript, e para os buscadores, nada some.
export default function Reveal({
  as: Tag = "section",
  on = "all",
  className = "",
  children,
  ...props
}) {
  const ref = useRef(null);
  const [state, setState] = useState(null);
  const stateClass = { hidden: HIDDEN[on], shown: styles.shown }[state];

  useEffect(() => {
    let first = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const onScreenAtLoad = first && entry.isIntersecting;
        if (onScreenAtLoad) observer.disconnect();
        else if (first) setState("hidden");
        else if (isEnough(entry)) {
          setState("shown");
          observer.disconnect();
        }
        first = false;
      },
      { threshold: [0, 0.05, 0.1, 0.15, PHONE_RATIO, 0.25, WIDE_RATIO] },
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={[className, stateClass].filter(Boolean).join(" ")}
      // Quem navega pelo teclado nunca foca algo invisível.
      onFocus={() => setState((current) => (current === "hidden" ? "shown" : current))}
      {...props}
    >
      {children}
    </Tag>
  );
}
