"use client";

import { useRef, useState } from "react";

// Uma imagem do card, por link temporário. Se o link venceu (card aberto há mais de 1 hora),
// pede outro sozinha, uma vez. Se ainda assim não abrir, mostra `fallback`.
// onExpired(): busca links novos. wrap(img): envolve a imagem, como num botão.
export default function CardImage({ image, onExpired, fallback, className, wrap = (img) => img }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const renewed = useRef(false);

  if (!image.url || image.url === failedUrl) return fallback;

  return wrap(
    // Por quê não next/image: ele guardaria no servidor uma cópia de uma imagem privada.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.url}
      alt={image.name}
      loading="lazy"
      decoding="async"
      className={className}
      onLoad={() => {
        renewed.current = false;
      }}
      onError={() => {
        setFailedUrl(image.url);
        if (renewed.current) return;
        renewed.current = true;
        onExpired();
      }}
    />,
  );
}
