import { useEffect, useRef, type CSSProperties, type MouseEvent, type WheelEvent } from "react";
import type { WheelBorder, WheelConfig } from "../ipc";
import { t, useLanguage } from "../i18n";
import { Icon } from "../ui/Icon";
import { DEFAULT_ACCENT, readableFill, readableTint } from "./color";
import {
  type ItemKind,
  type Mode,
  type WheelItem,
  isCustomMode,
  itemKind,
  modeIcon,
} from "./formats";
import {
  CENTER,
  RING_RADIUS,
  RING_WIDTH,
  WINDOW_SIZE,
  arcPath,
  edgeArcs,
  isInsideDisk,
  moreMarkPath,
  partCenter,
  sectorCenterAngle,
  tilePath,
} from "./geometry";
import { type NameLayout, nameLayout } from "./nameLayout";
import {
  type HubText,
  type Point,
  digitSector,
  partText,
  stepSector,
  usableSector,
} from "./selection";
import { widestWord } from "./textWidth";

export type Phase = "open" | "closing" | "closed";

/** Conversion lancée depuis la part `index`. */
export interface Work {
  index: number;
  state: "working" | "done" | "failed";
  /** Avancement de 0 à 1, connu pour les vidéos. */
  progress?: number;
  /** Textes pendant et après l'action, « Conversion… » et « Converti » par défaut. */
  labels?: { working: string; done: string };
  /** Fichiers produits : le centre se laisse glisser vers une autre app. */
  outputs?: string[];
}

interface WheelProps {
  phase: Phase;
  mode: Mode;
  /** Roue suivante au clic sur le centre, `null` si une seule roue est active. */
  next: Mode | null;
  /** Nom de la roue affichée et de la suivante, quand ce sont des roues personnalisées. */
  title?: string;
  nextTitle?: string;
  items: readonly WheelItem[];
  disabled: Set<string>;
  highlighted: number | null;
  hub: HubText | null;
  work: Work | null;
  /** Fichier maintenu au centre : l'anneau se remplit pendant `dwellMs` avant la bascule. */
  dwelling: boolean;
  dwellMs: number;
  /** Part sur laquelle on reste : son bord se remplit avant d'ouvrir sa sous-roue. */
  dwellPart?: number | null;
  /** Sous-roue ouverte : le centre ramène à la roue d'avant. */
  back?: boolean;
  /** Couleur d'une part allumée, choisie dans les réglages ; le cuivre de Rutile sinon. */
  accent?: string | null;
  border?: WheelBorder;
  /** Couleur du contour « color » ; celle d'une part allumée sinon. */
  borderColor?: string | null;
  glass?: WheelConfig["glass"];
  /** Échelle d'affichage, pour l'aperçu réduit des réglages. */
  scale?: number;
  /** La roue répond au clavier de toute la fenêtre (pas l'aperçu des réglages). */
  keyboard?: boolean;
  /** `keyboard` : la part est choisie au clavier, pas pointée. */
  onPointer: (point: Point | null, keyboard?: boolean) => void;
  onSelect: (index: number) => void;
  onOutsideClick: () => void;
  /** Clic au centre : passe à la roue suivante. */
  onToggleMode: () => void;
  /** Glisser commencé sur le centre, quand il montre un fichier produit. */
  onDragOutputs?: (paths: string[]) => void;
  /** Place de la roue affichée parmi celles du clic au centre : un segment d'anneau par roue. */
  place?: { count: number; current: number };
  /** Molette ou glissé à deux doigts : roue suivante (1) ou précédente (-1). */
  onStep?: (step: 1 | -1) => void;
}

/** Défilement à cumuler avant de changer de roue, puis pause avant le changement suivant. */
const SCROLL_STEP = 40;
const SCROLL_PAUSE_MS = 280;

/** Taille des images d'une part : une roue chargée laisse moins de place à chacune. */
type Density = "roomy" | "regular" | "tight";
const IMAGE_SIZES: Record<Density, { glyph: number; app: number }> = {
  roomy: { glyph: 36, app: 50 },
  regular: { glyph: 34, app: 46 },
  tight: { glyph: 31, app: 40 },
};
/** Épaisseur du trait des pictogrammes à l'écran, la même à toutes les tailles. */
const GLYPH_STROKE = 2;
const densityOf = (count: number): Density =>
  count <= 6 ? "roomy" : count <= 8 ? "regular" : "tight";

/** Texte du centre : un mot trop long pour lui (en allemand, en russe) s'écrit plus petit. */
const HUB_WIDTH = 94;
const HUB_SIZE = 12;
const HUB_MIN_SIZE = 10;
/** Écart entre deux segments de l'anneau, en degrés. */
const RING_GAP = 7;

/** Nom court d'une roue ; `title` est celui d'une roue personnalisée. */
export function modeName(mode: Mode, title?: string): string {
  return isCustomMode(mode) ? title || t("wheel.mode.custom") : t(`wheel.mode.${mode}`);
}

function ItemContent({
  item,
  kind,
  density,
  name,
}: {
  item: WheelItem;
  kind: ItemKind;
  density: Density;
  name: NameLayout | null;
}) {
  const { glyph, app } = IMAGE_SIZES[density];
  if (kind === "format") return <span className="part-format">{item.label}</span>;
  if (name) {
    return (
      <span
        className="part-name"
        data-lines={name.lines}
        style={{ maxWidth: name.width, fontSize: name.size }}
      >
        {item.label}
      </span>
    );
  }
  if (kind === "icon") {
    return (
      <img className="part-app" src={item.icon} alt="" width={app} height={app} draggable={false} />
    );
  }
  return (
    <Icon name={item.glyph ?? "plus"} size={glyph} weight={(GLYPH_STROKE * 24) / glyph} />
  );
}

/** Position dans la roue, ramenée à sa taille réelle si elle est affichée réduite. */
function localPoint(event: MouseEvent<HTMLElement>, scale: number): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  return [(event.clientX - rect.left) / scale, (event.clientY - rect.top) / scale];
}

/**
 * Angle de la part allumée. Elle tourne vers la nouvelle part par le plus court chemin,
 * et apparaît directement en place quand rien n'était allumé.
 */
function useLitAngle(highlighted: number | null, count: number) {
  const angle = useRef(0);
  const wasVisible = useRef(false);
  const appearing = highlighted !== null && !wasVisible.current;
  if (highlighted !== null) {
    const target = sectorCenterAngle(highlighted, count);
    const delta = ((((target - angle.current) % 360) + 540) % 360) - 180;
    angle.current += delta;
  }
  wasVisible.current = highlighted !== null;
  return { angle: angle.current, appearing };
}

/** L'anneau du centre, seul signe de tout ce qui dure : un segment par roue au repos, puis le
 * remplissage d'une attente ou d'une conversion. */
function Ring({
  place,
  work,
  dwelling,
  dwellMs,
}: Pick<WheelProps, "place" | "work" | "dwelling" | "dwellMs">) {
  const circle = { cx: CENTER, cy: CENTER, r: RING_RADIUS, strokeWidth: RING_WIDTH };
  if (!work && !dwelling && place && place.count > 1) {
    const half = 180 / place.count - RING_GAP / 2;
    return (
      <g className="ring">
        {Array.from({ length: place.count }, (_, index) => {
          // Le premier en haut, les suivants dans le sens horaire, comme les parts
          const middle = (index * 360) / place.count;
          return (
            <path
              key={index}
              className="ring-segment"
              d={arcPath(RING_RADIUS, middle - half, middle + half)}
              strokeWidth={RING_WIDTH}
              data-current={index === place.current}
            />
          );
        })}
      </g>
    );
  }
  const progress = work?.state === "working" ? work.progress : undefined;
  return (
    <g className="ring">
      <circle className="ring-segment" {...circle} />
      {dwelling && (
        <circle
          className="ring-value ring-dwell"
          {...circle}
          pathLength={1}
          style={{ "--dwell-ms": `${dwellMs}ms` } as CSSProperties}
        />
      )}
      {progress !== undefined && (
        <circle
          className="ring-value"
          {...circle}
          pathLength={1}
          strokeDashoffset={1 - progress}
        />
      )}
      {work?.state === "working" && progress === undefined && (
        <circle className="ring-value ring-spin" {...circle} pathLength={1} />
      )}
      {work && work.state !== "working" && (
        <circle className="ring-result" {...circle} data-state={work.state} />
      )}
    </g>
  );
}

function HubLabel({ text, tone = "action" }: { text: string; tone?: HubText["tone"] }) {
  const size = Math.min(HUB_SIZE, (HUB_SIZE * HUB_WIDTH) / widestWord(text, HUB_SIZE));
  return (
    <span
      className="hub-label"
      data-tone={tone}
      style={tone === "file" ? undefined : { fontSize: Math.max(size, HUB_MIN_SIZE) }}
    >
      {text}
    </span>
  );
}

function HubContent({
  hub,
  work,
  mode,
  title,
}: {
  hub: HubText | null;
  work: Work | null;
  mode: Mode;
  title?: string;
}) {
  if (work?.state === "working") {
    const label = work.labels?.working ?? t("wheel.labels.convert.working");
    return (
      <span className="hub-text">
        {work.progress !== undefined && (
          <span className="hub-figure">
            {t("wheel.hub.percent", { percent: Math.round(work.progress * 100) })}
          </span>
        )}
        <span className="hub-hint">{label}</span>
      </span>
    );
  }
  if (work) {
    const done = work.state === "done";
    return (
      <span className="hub-text" key={work.state}>
        <Icon name={done ? "check" : "alert"} size={24} weight={2.25} />
        <HubLabel
          text={done ? (work.labels?.done ?? t("wheel.labels.convert.done")) : t("wheel.hub.failed")}
        />
        {done && work.outputs && work.outputs.length > 0 && (
          <span className="hub-hint">{t("wheel.hub.dragResult")}</span>
        )}
      </span>
    );
  }
  // Au repos, le centre dit sur quelle roue on est, et avec quel fichier
  const icon = !hub || hub.tone === "file" ? modeIcon(mode) : null;
  return (
    // La clé relance l'animation d'apparition à chaque changement de texte
    <span className="hub-text" key={hub?.label ?? mode}>
      {icon && <Icon name={icon} size={hub ? 20 : 24} />}
      <HubLabel text={hub?.label ?? modeName(mode, title)} tone={hub?.tone} />
      {hub?.hint && <span className="hub-hint">{hub.hint}</span>}
    </span>
  );
}

export function Wheel({
  phase,
  mode,
  next,
  title,
  nextTitle,
  items,
  disabled,
  highlighted,
  hub,
  work,
  dwelling,
  dwellMs,
  dwellPart = null,
  back = false,
  accent,
  border = "none",
  borderColor = null,
  glass = "off",
  scale = 1,
  keyboard = false,
  onPointer,
  onSelect,
  onOutsideClick,
  onToggleMode,
  onDragOutputs,
  place,
  onStep,
}: WheelProps) {
  // Les textes se relisent à chaque changement de langue
  useLanguage();
  const count = items.length;
  const density = densityOf(count);
  const lit = useLitAngle(highlighted, count);
  const busy = work !== null;
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // ← → passent d'une part à l'autre : le focus l'allume et Entrée la lance. Un chiffre la
  // lance directement.
  useEffect(() => {
    if (!keyboard || busy) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const digit = digitSector(event.code, count);
      if (digit !== null) {
        event.preventDefault();
        if (!event.repeat && !disabled.has(items[digit].id)) onSelect(digit);
        return;
      }
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const focused = buttons.current.findIndex(
        (button) => button !== null && button === document.activeElement,
      );
      const step = event.key === "ArrowRight" ? 1 : -1;
      const index = stepSector(focused >= 0 ? focused : highlighted, step, disabled, items);
      if (index !== null) buttons.current[index]?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keyboard, busy, count, disabled, items, highlighted, onSelect]);

  // La molette ou deux doigts sur le pavé tactile passent d'une roue à l'autre
  const scroll = useRef({ total: 0, pausedUntil: 0 });
  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (!onStep) return;
    const now = event.timeStamp;
    if (now < scroll.current.pausedUntil) return;
    scroll.current.total +=
      Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (Math.abs(scroll.current.total) < SCROLL_STEP) return;
    onStep(scroll.current.total > 0 ? 1 : -1);
    scroll.current = { total: 0, pausedUntil: now + SCROLL_PAUSE_MS };
  };

  // Un clic n'importe où dans une part vaut un clic sur son bouton
  const handleClick = (event: MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element).closest("button")) return;
    const [x, y] = localPoint(event, scale);
    if (!isInsideDisk(x, y)) {
      onOutsideClick();
      return;
    }
    const index = usableSector(x, y, disabled, items);
    if (index !== null) onSelect(index);
  };

  // Une part s'allume dans sa propre couleur si elle en a une, sinon dans celle de la roue. La
  // dernière reste pendant que la case s'éteint
  const litColor = useRef<string>(DEFAULT_ACCENT);
  if (highlighted !== null) {
    litColor.current = items[highlighted]?.color ?? accent ?? DEFAULT_ACCENT;
  }
  const fill = readableFill(litColor.current);
  const accentFill = readableFill(accent ?? DEFAULT_ACCENT);
  const colors = {
    "--lit": fill.background,
    "--lit-ink": fill.ink,
    "--ring-value": accentFill.background,
    ...(border === "color" && { "--disc-line": borderColor ?? accent ?? DEFAULT_ACCENT }),
  } as CSSProperties;

  return (
    <div
      className="wheel-root"
      style={colors}
      data-border={border}
      data-glass={glass}
      data-busy={busy}
      data-hot={!busy && highlighted !== null}
      onPointerMove={busy ? undefined : (event) => onPointer(localPoint(event, scale))}
      onPointerLeave={busy ? undefined : () => onPointer(null)}
      onClick={busy ? undefined : handleClick}
      onWheel={busy ? undefined : handleWheel}
    >
      <div className="wheel" data-phase={phase} data-density={density}>
        <div className="disc" />
        <svg
          className="wheel-art"
          width={WINDOW_SIZE}
          height={WINDOW_SIZE}
          viewBox={`0 0 ${WINDOW_SIZE} ${WINDOW_SIZE}`}
          aria-hidden="true"
        >
          {items.map((item, index) => (
            <path
              key={index}
              className="tile"
              d={tilePath(index, count)}
              data-quiet={item.empty || disabled.has(item.id)}
            />
          ))}
          <path
            className="tile-lit"
            d={tilePath(0, count)}
            data-visible={highlighted !== null}
            data-appearing={lit.appearing}
            style={{ transform: `rotate(${lit.angle}deg)` }}
          />
          {items.map(
            (item, index) =>
              item.more &&
              !disabled.has(item.id) && (
                <path
                  key={index}
                  className="tile-more"
                  d={moreMarkPath(index, count)}
                  data-active={highlighted === index}
                />
              ),
          )}
          {dwellPart !== null &&
            edgeArcs(dwellPart, count).map((arc) => (
              <path
                key={arc}
                className="tile-dwell"
                d={arc}
                pathLength={1}
                style={{ "--dwell-ms": `${dwellMs}ms` } as CSSProperties}
              />
            ))}
          <Ring place={place} work={work} dwelling={dwelling} dwellMs={dwellMs} />
        </svg>

        {items.map((item, index) => {
          const kind = itemKind(item, items);
          const isDisabled = disabled.has(item.id);
          const name = kind === "name" ? nameLayout(item.label, index, count) : null;
          const [x, y] = name ? [name.x, name.y] : partCenter(index, count);
          const style = {
            left: x,
            top: y,
            "--order": index,
            ...(item.color && { "--tint": readableTint(item.color) }),
          } as CSSProperties;
          const action = partText(item).label;
          return (
            <button
              // La clé change avec la roue : les parts réapparaissent l'une après l'autre
              key={`${mode}-${item.id}`}
              ref={(button) => {
                buttons.current[index] = button;
              }}
              type="button"
              className="part"
              data-kind={kind}
              style={style}
              disabled={isDisabled || busy}
              data-unavailable={isDisabled}
              data-active={highlighted === index}
              aria-label={
                isDisabled
                  ? t("wheel.item.unavailable", { label: item.label })
                  : item.badge
                    ? t("wheel.item.withBadge", { action, badge: item.badge })
                    : action
              }
              onFocus={() => onPointer(partCenter(index, count), true)}
              onBlur={() => onPointer(null)}
              onClick={() => onSelect(index)}
            >
              <ItemContent item={item} kind={kind} density={density} name={name} />
              {/* Notifications de l'app, comme dans le Dock */}
              {item.badge && <span className="part-badge">{item.badge}</span>}
            </button>
          );
        })}

        {work?.state === "done" && work.outputs?.length && onDragOutputs ? (
          // Le fichier produit part d'ici vers une autre app, comme depuis le Finder
          <div
            className="hub hub-drag"
            aria-live="polite"
            onPointerDown={(event) => {
              event.preventDefault();
              onDragOutputs(work.outputs ?? []);
            }}
          >
            <HubContent hub={hub} work={work} mode={mode} title={title} />
          </div>
        ) : busy || (!next && !back) ? (
          <div className="hub" title={hub?.title} aria-live="polite">
            <HubContent hub={hub} work={work} mode={mode} title={title} />
          </div>
        ) : (
          <button
            type="button"
            className="hub hub-toggle"
            title={hub?.title}
            aria-label={
              next && !back
                ? t("wheel.hub.switchTo", { name: modeName(next, nextTitle) })
                : t("wheel.hub.back")
            }
            onClick={onToggleMode}
          >
            <HubContent hub={hub} work={work} mode={mode} title={title} />
          </button>
        )}
      </div>
    </div>
  );
}
