import { useId } from "react";
import { t } from "../i18n";
import { Icon } from "../ui/Icon";
import { PALETTE } from "./palette";

/** Pastilles de couleur : d'abord celle d'origine, puis la palette, et le sélecteur du système
 * pour toute autre. Choisir celle d'origine rend `null`. */
export function Swatches({
  label,
  value,
  original,
  onPick,
}: {
  label: string;
  /** Couleur choisie, `null` pour celle d'origine. */
  value: string | null;
  /** Ce que vaut l'absence de choix ; sans couleur, la pastille est barrée. */
  original: { name: string; color: string | null };
  onPick: (color: string | null) => void;
}) {
  const name = useId();
  const other = value !== null && !PALETTE.some(({ color }) => color === value);
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      <Swatch
        name={name}
        label={original.name}
        color={original.color}
        checked={value === null}
        onPick={() => onPick(null)}
      />
      {PALETTE.map((choice) => (
        <Swatch
          key={choice.color}
          name={name}
          label={t(choice.name)}
          color={choice.color}
          checked={value === choice.color}
          onPick={() => onPick(choice.color)}
        />
      ))}
      <label
        className="swatch swatch-other"
        title={t("settings.colors.swatch.more")}
        data-checked={other || undefined}
        style={other ? { background: value } : undefined}
      >
        <input
          type="color"
          aria-label={t("settings.colors.swatch.more")}
          value={value ?? original.color ?? PALETTE[0].color}
          onChange={(event) => onPick(event.target.value.toLowerCase())}
        />
        {!other && <Icon name="plus" size={12} weight={3} />}
      </label>
    </div>
  );
}

function Swatch({
  name,
  label,
  color,
  checked,
  onPick,
}: {
  name: string;
  label: string;
  color: string | null;
  checked: boolean;
  onPick: () => void;
}) {
  return (
    <label
      className="swatch"
      title={label}
      data-checked={checked || undefined}
      data-none={color === null || undefined}
      style={color ? { background: color } : undefined}
    >
      <input type="radio" name={name} aria-label={label} checked={checked} onChange={onPick} />
    </label>
  );
}
