"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import buttonStyles from "@/components/ui/Button/Button.module.css";
import styles from "./NavLinks.module.css";

const LINKS = [
  { href: "/quadros", label: "Quadros" },
  { href: "/arquivo", label: "Arquivo" },
];

export default function NavLinks({ className = "" }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Principal" className={styles.nav}>
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? "page" : undefined}
          className={`${buttonStyles.button} ${buttonStyles.ghost} ${styles.link} ${className}`}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
