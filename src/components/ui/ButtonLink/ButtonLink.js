import Link from "next/link";
import buttonStyles from "@/components/ui/Button/Button.module.css";

// Link com a aparência do Button: navega, então é <a>, e não <button>.
export default function ButtonLink({ variant = "primary", className = "", children, ...props }) {
  const classes = [buttonStyles.button, buttonStyles[variant], className].filter(Boolean).join(" ");

  return (
    <Link className={classes} {...props}>
      {children}
    </Link>
  );
}
