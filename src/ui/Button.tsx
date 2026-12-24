import type { ButtonHTMLAttributes } from "react";
import { Icon, type IconName } from "./Icon";

type NativeProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "type">;

/** Bouton de Rutile. `primary` : l'action principale, une seule par écran. `danger` : ce qui ne se
 * rattrape pas. */
export function Button({
  variant = "secondary",
  large,
  submit,
  children,
  ...native
}: NativeProps & {
  variant?: "primary" | "secondary" | "danger";
  large?: boolean;
  submit?: boolean;
}) {
  return (
    <button
      type={submit ? "submit" : "button"}
      className="button"
      data-variant={variant}
      data-large={large || undefined}
      {...native}
    >
      {children}
    </button>
  );
}

/** Bouton réduit à son pictogramme ; `label` le nomme, au survol comme pour un lecteur d'écran. */
export function IconButton({
  icon,
  label,
  ...native
}: NativeProps & { icon: IconName; label: string }) {
  return (
    <button type="button" className="icon-button" aria-label={label} title={label} {...native}>
      <Icon name={icon} size={16} weight={2} />
    </button>
  );
}
