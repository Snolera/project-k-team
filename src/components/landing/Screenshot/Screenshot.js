import { getImageProps } from "next/image";
import styles from "./Screenshot.module.css";

// Print do app. <picture> faz o navegador baixar só um dos dois: celular ou computador.
export default function Screenshot({
  desktop,
  mobile,
  alt,
  sizes = "(min-width: 1024px) 752px, 100vw",
  strip = false,
  priority = false,
  className = "",
}) {
  const common = {
    alt,
    sizes,
    loading: priority ? "eager" : "lazy",
    fetchPriority: priority ? "high" : undefined,
  };
  const { props: large } = getImageProps({ ...common, ...desktop });
  const { props: small } = getImageProps({ ...common, ...mobile });

  return (
    <picture className={`${styles.shot} ${strip ? styles.strip : ""} ${className}`}>
      <source
        media="(min-width: 768px)"
        srcSet={large.srcSet}
        sizes={sizes}
        width={desktop.width}
        height={desktop.height}
      />
      <img {...small} alt={alt} className={styles.image} />
    </picture>
  );
}
