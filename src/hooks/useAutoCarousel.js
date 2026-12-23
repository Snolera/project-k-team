import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

// O mesmo limite está na @media de StepsCarousel.module.css.
const CAROUSEL_QUERY = "(max-width: 767.98px)";
export const INTERVAL = 2000;

// Rolagem parada: sem evento por este tempo. O "scrollend" ainda falta em iPhones antigos.
const SETTLE_TIME = 120;

const leftOf = (track, index) => track.children[index].offsetLeft - track.children[0].offsetLeft;

// Fila que desliza com encaixe (CSS) e troca sozinha no celular. A posição da rolagem
// é a fonte da verdade: dedo, bolinha e troca automática passam pelo mesmo onScroll.
// A fila tem `count` passos e, no fim, uma cópia do primeiro: ela dá a volta sem voltar.
export function useAutoCarousel(count) {
  const trackRef = useRef(null);
  const touching = useRef(false);
  const settleTimer = useRef(null);
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);
  const running = playing && visible && !held && !reducedMotion;

  // Visível = passa pelo meio da tela. Funciona também com o celular deitado.
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      rootMargin: "-40% 0px",
    });
    observer.observe(trackRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(settleTimer.current), []);

  // Parado na cópia, troca pelo original sem animação: as duas imagens são iguais.
  function settle() {
    clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      const track = trackRef.current;
      const end = leftOf(track, count);
      if (touching.current || end === 0 || track.scrollLeft < end - 1) return;
      track.scrollTo({ left: 0, behavior: "instant" });
    }, SETTLE_TIME);
  }

  function release() {
    touching.current = false;
    settle();
  }

  function show(index) {
    trackRef.current.scrollTo({
      left: leftOf(trackRef.current, index),
      behavior: reducedMotion ? "instant" : "smooth",
    });
  }

  // `active` nas dependências: cada passo ganha o intervalo inteiro.
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      if (!window.matchMedia(CAROUSEL_QUERY).matches) return;
      const track = trackRef.current;
      track.scrollTo({ left: leftOf(track, active + 1), behavior: "smooth" });
    }, INTERVAL);
    return () => clearInterval(timer);
  }, [running, active]);

  const holdProps = {
    onFocus: () => setHeld(true),
    onBlur: () => setHeld(false),
    // Só mouse: no toque, o "enter" chega sem o "leave" e travaria a troca.
    onPointerEnter: (event) => event.pointerType === "mouse" && setHeld(true),
    onPointerLeave: () => setHeld(false),
  };

  return {
    active,
    playing,
    holdProps,
    togglePlaying: () => setPlaying((value) => !value),
    goTo(index) {
      setPlaying(false);
      show(index);
    },
    trackProps: {
      ...holdProps,
      ref: trackRef,
      onTouchStart: () => (touching.current = true),
      onTouchEnd: release,
      onTouchCancel: release,
      onScroll(event) {
        const track = event.currentTarget;
        const step = leftOf(track, 1);
        if (step > 0) setActive(Math.round(track.scrollLeft / step) % count);
        // A pessoa escolheu um passo com o dedo: não tirar dela.
        if (touching.current) setPlaying(false);
        settle();
      },
    },
  };
}
