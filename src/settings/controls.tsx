/** Briques des pages de réglages : une section, une ligne, et ses contrôles. */

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { t } from "../i18n";
import type { Settings } from "../ipc";
import { Icon } from "../ui/Icon";
import type { SortableRow, useSortable } from "./useSortable";

/** Partie des réglages qu'un enregistrement concerne : ses erreurs s'affichent sous elle. */
export type SectionId =
  | "wheels"
  | "colors"
  | "actions"
  | "custom"
  | "apps"
  | "share"
  | "shortcut"
  | "shake"
  | "quality"
  | "startup"
  | "updates"
  | "language";

export type Change = (section: SectionId, patch: Partial<Settings>) => void;
export type Errors = Partial<Record<SectionId, string>>;

/** Les curseurs n'enregistrent qu'une fois relâchés depuis un court instant. */
export const SLIDER_COMMIT_MS = 300;

export function SectionError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="section-error" role="alert">
      <Icon name="alert" size={16} weight={2.25} />
      {message}
    </p>
  );
}

/** Réglages qui vont ensemble, sur une même carte. */
export function Section({
  title,
  note,
  error,
  sorting,
  children,
}: {
  title?: string;
  /** Explication sous la carte : hors d'elle, pour ne pas passer pour une option. */
  note?: string;
  error?: string;
  /** Une ligne est en train d'être glissée : les autres s'écartent en douceur. */
  sorting?: boolean;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section className="section" aria-labelledby={title ? id : undefined}>
      {title && <h2 id={id}>{title}</h2>}
      <div className="card" data-sorting={sorting || undefined}>
        {children}
      </div>
      {note && <p className="section-note">{note}</p>}
      <SectionError message={error} />
    </section>
  );
}

export function Row({
  label,
  hint,
  icon,
  muted,
  stacked,
  sortable,
  handle,
  onLit,
  children,
}: {
  label: string;
  hint?: ReactNode;
  icon?: ReactNode;
  /** Élément masqué ou vide : son nom s'efface un peu. */
  muted?: boolean;
  /** Le contrôle passe sous le nom, sur toute la largeur. */
  stacked?: boolean;
  /** Ligne d'une liste qu'on réordonne en glissant, par sa poignée `handle`. */
  sortable?: SortableRow;
  handle?: ReactNode;
  /** La souris ou le focus arrive sur la ligne, ou la quitte. */
  onLit?: (lit: boolean) => void;
  children?: ReactNode;
}) {
  return (
    <div
      className="row"
      data-muted={muted || undefined}
      data-stacked={stacked || undefined}
      data-dragging={sortable?.dragging || undefined}
      ref={sortable?.ref}
      style={sortable?.style}
      onPointerEnter={onLit && (() => onLit(true))}
      onPointerLeave={onLit && (() => onLit(false))}
      onFocus={onLit && (() => onLit(true))}
      onBlur={onLit && (() => onLit(false))}
    >
      {handle}
      {icon}
      <div className="row-text">
        <span className="row-label">{label}</span>
        {hint && <span className="row-hint">{hint}</span>}
      </div>
      {children && <div className="row-control">{children}</div>}
    </div>
  );
}

/** Poignée d'une ligne déplaçable : à glisser, ou flèches haut et bas au clavier. */
export function DragHandle({
  label,
  ...handle
}: { label: string } & ReturnType<ReturnType<typeof useSortable>["handle"]>) {
  return (
    <button
      type="button"
      className="drag-handle"
      aria-label={t("settings.controls.move", { label })}
      title={t("settings.controls.drag")}
      {...handle}
    >
      <Icon name="grip" size={16} />
    </button>
  );
}

/** Dernière ligne d'une liste : ajoute un élément. */
export function AddRow({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="row add-row" onClick={onClick}>
      <span className="part-icon">
        <Icon name="plus" size={16} weight={2} />
      </span>
      {label}
    </button>
  );
}

export function Toggle({
  id,
  checked,
  label,
  disabled,
  onChange,
}: {
  id?: string;
  checked: boolean;
  label: string;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="toggle"
      disabled={disabled}
      onClick={() => onChange(!checked)}
    />
  );
}

export function Slider({
  label,
  value,
  min,
  max,
  step,
  disabled,
  formatValue = String,
  ends,
  onCommit,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  formatValue?: (value: number) => string;
  /** Ce que veulent dire les deux bouts, à la place de la valeur. */
  ends?: [string, string];
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => setDraft(value), [value]);

  const update = (next: number) => {
    setDraft(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => onCommit(next), SLIDER_COMMIT_MS);
  };

  return (
    <div className="slider" data-disabled={disabled || undefined}>
      {ends && <span>{ends[0]}</span>}
      <input
        type="range"
        aria-label={label}
        aria-valuetext={ends ? undefined : formatValue(draft)}
        min={min}
        max={max}
        step={step}
        value={draft}
        disabled={disabled}
        style={{ "--fill": `${((draft - min) / (max - min)) * 100}%` } as CSSProperties}
        onChange={(event) => update(Number(event.target.value))}
      />
      {ends ? <span>{ends[1]}</span> : <output>{formatValue(draft)}</output>}
    </div>
  );
}

/** Menu de choix du système. */
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string; lang?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <span className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} lang={option.lang}>
            {option.label}
          </option>
        ))}
      </select>
      <Icon name="chevron" size={16} weight={2} />
    </span>
  );
}

/** Quelques choix côte à côte, dont un seul est pris. Aucun ne l'est quand `value` est `null`. */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | null;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const name = useId();
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((option) => (
        <label key={option.value}>
          <input
            type="radio"
            name={name}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
          />
          <span>{option.label}</span>
        </label>
      ))}
    </div>
  );
}

/** État d'une autorisation ou d'un outil : un pictogramme et un mot, jamais la seule couleur. */
export function Status({
  tone,
  children,
}: {
  tone: "good" | "bad" | "neutral";
  children: string;
}) {
  return (
    <span className="status" data-tone={tone}>
      {tone !== "neutral" && (
        <Icon name={tone === "good" ? "check" : "alert"} size={16} weight={2.25} />
      )}
      {children}
    </span>
  );
}

/** Marque la place d'un fragment de code dans un texte traduit. */
const CODE_MARK = "\u0001";

/** Texte traduit qui cite une commande : elle s'écrit en police de code, et se copie. */
export function TextWithCode({ text, code }: { text: (code: string) => string; code: string }) {
  const [before, after = ""] = text(CODE_MARK).split(CODE_MARK);
  return (
    <>
      {before}
      <code>{code}</code>
      {after}
    </>
  );
}
