import type { AppView, ShareView, Variant } from "../ipc";
import type { IconName } from "../ui/Icon";
import { MAX_SECTORS, SECTOR_COUNT } from "./geometry";
import { type MessageKey, t } from "../i18n";

// Ordre des parts, dans le sens horaire en partant du haut
export const OUTPUT_FORMATS = [
  { id: "png", label: "PNG", format: true },
  { id: "jpeg", label: "JPEG", format: true },
  { id: "webp", label: "WebP", format: true },
  { id: "avif", label: "AVIF", format: true },
  { id: "svg", label: "SVG", format: true },
  { id: "ico", label: "ICO", format: true },
] as const;

export const VIDEO_FORMATS = [
  { id: "mp4", label: "MP4", format: true },
  { id: "webm", label: "WebM", format: true },
  { id: "mov", label: "MOV", format: true },
  { id: "mkv", label: "MKV", format: true },
  { id: "gif", label: "GIF", format: true },
  {
    id: "mp3",
    label: "MP3",
    format: true,
    get action() {
      return t("wheel.actions.video.mp3.action");
    },
  },
] as const;

export type OutputFormat = (typeof OUTPUT_FORMATS)[number]["id"];
export type VideoFormat = (typeof VIDEO_FORMATS)[number]["id"];

/** Les roues de Rutile. */
export type BuiltinMode = "image" | "video" | "apps" | "share" | "actions";
/** Roue faite par l'utilisateur, désignée par son identifiant. */
export type CustomMode = `custom:${string}`;
/** Les roues entre lesquelles le clic au centre fait passer. */
export type Mode = BuiltinMode | CustomMode;

export const ALL_MODES: readonly BuiltinMode[] = ["image", "video", "apps", "share", "actions"];

export const isCustomMode = (mode: Mode): mode is CustomMode => mode.startsWith("custom:");

const MODE_ICONS: Record<BuiltinMode, IconName> = {
  image: "image",
  video: "video",
  apps: "apps",
  share: "share",
  actions: "bolt",
};

/** Pictogramme d'une roue, le même sur la roue et dans les réglages. */
export const modeIcon = (mode: Mode): IconName =>
  isCustomMode(mode) ? "wheel" : MODE_ICONS[mode];

export const customMode = (id: string): CustomMode => `custom:${id}`;

/** Place de la roue personnalisée `mode` dans la liste des roues de l'utilisateur, -1 si ce
 * n'en est pas une ou qu'elle n'existe plus. */
export function customIndex(mode: Mode, wheels: readonly { id: string }[]): number {
  return isCustomMode(mode) ? wheels.findIndex((wheel) => customMode(wheel.id) === mode) : -1;
}

/** Roues dont les parts sont un arbre d'actions, avec leurs sous-roues : la roue Actions et
 * les roues personnalisées. */
export const isTreeMode = (mode: Mode): boolean => mode === "actions" || isCustomMode(mode);

/** Contenu d'une part de la roue : un format, ou une app. */
export interface WheelItem {
  id: string;
  label: string;
  /** Texte du centre au survol, « Convertir en … » par défaut. */
  action?: string;
  /** Texte du centre quand un fichier glissé survole la part, s'il diffère. */
  dragAction?: string;
  /** Seconde ligne du centre au survol. */
  hint?: string;
  /** Le nom suffit à la part, écrit en grand : PNG, MP4, HEX… */
  format?: boolean;
  /** Pictogramme d'une action. */
  glyph?: IconName;
  /** Icône d'app, en data URL. */
  icon?: string;
  /** Couleur choisie dans les réglages ; une part est neutre tant qu'on ne lui en donne pas. */
  color?: string;
  /** La part ne fait qu'ouvrir d'autres choix : `action` dit lesquels. */
  group?: boolean;
  /** Rester sur la part ouvre d'autres choix : elle porte un repère. */
  more?: boolean;
  /** Part de la roue des apps ou de partage laissée libre. */
  empty?: boolean;
  /** Pastille de notifications de l'app, comme dans le Dock. */
  badge?: string;
}

/** Ce que montre une part, seul au milieu de sa case : un format en toutes lettres, un
 * pictogramme, l'icône d'une app, un « + » pour une place libre, ou son nom. */
export type ItemKind = "format" | "glyph" | "icon" | "add" | "name";

/** Une part se reconnaît à son image, et le centre dit le reste quand elle s'allume. Sans image
 * à elle (deux commandes, deux dossiers ont la même), elle montre son nom à la place. */
export function itemKind(item: WheelItem, items: readonly WheelItem[]): ItemKind {
  if (item.format) return "format";
  if (item.empty) return "add";
  const image = item.glyph ?? item.icon;
  const shared = items.some(
    (other) => other.label !== item.label && (other.glyph ?? other.icon) === image,
  );
  if (!image || shared) return "name";
  return item.glyph ? "glyph" : "icon";
}

export function formatsFor(mode: "image" | "video"): readonly WheelItem[] {
  return mode === "image" ? OUTPUT_FORMATS : VIDEO_FORMATS;
}

/** Variantes proposées en restant sur un format : la qualité ne change rien à un PNG, et un SVG
 * ou un ICO n'en a pas. */
export const FORMAT_VARIANTS: Readonly<Record<OutputFormat, readonly Variant[]>> = {
  png: ["fullHd", "half"],
  jpeg: ["best", "light", "fullHd", "half"],
  webp: ["best", "light", "fullHd", "half"],
  avif: ["best", "light", "fullHd", "half"],
  svg: [],
  ico: [],
};

const VARIANTS: Record<Variant, { label: MessageKey; action: MessageKey; glyph: IconName }> = {
  best: {
    label: "wheel.variant.best.label",
    action: "wheel.variant.best.action",
    glyph: "star",
  },
  light: {
    label: "wheel.variant.light.label",
    action: "wheel.variant.light.action",
    glyph: "compress",
  },
  fullHd: {
    label: "wheel.variant.fullHd.label",
    action: "wheel.variant.fullHd.action",
    glyph: "resize",
  },
  half: {
    label: "wheel.variant.half.label",
    action: "wheel.variant.half.action",
    glyph: "shrink",
  },
};

/** Vrai si le format `id` propose des variantes. */
export const hasVariants = (id: string): boolean =>
  (FORMAT_VARIANTS[id as OutputFormat]?.length ?? 0) > 0;

/** Formats de la roue des images, avec l'indication du maintien sur ceux qui ont des variantes. */
export function imageItems(colors: Readonly<Record<string, string>>): WheelItem[] {
  return colorize(OUTPUT_FORMATS, colors).map((item) =>
    hasVariants(item.id) ? { ...item, hint: t("wheel.variant.hint"), more: true } : item,
  );
}

/** Parts de la sous-roue d'un format, dans sa couleur. */
export function variantItems(format: WheelItem): WheelItem[] {
  const variants = FORMAT_VARIANTS[format.id as OutputFormat] ?? [];
  return variants.map((variant) => ({
    id: `${format.id}:${variant}`,
    label: t(VARIANTS[variant].label),
    action: t(VARIANTS[variant].action, { format: format.label }),
    glyph: VARIANTS[variant].glyph,
    color: format.color,
  }));
}

/** Formats avec les couleurs choisies dans les réglages. */
export function colorize(
  items: readonly WheelItem[],
  colors: Readonly<Record<string, string>>,
): WheelItem[] {
  return items.map((item) => (colors[item.id] ? { ...item, color: colors[item.id] } : item));
}

/** Nombre de parts d'une roue d'apps ou de partage : six au moins, une par emplacement. */
function slotCount(slots: readonly unknown[]): number {
  return Math.min(Math.max(slots.length, SECTOR_COUNT), MAX_SECTORS);
}

/** Image d'une app, d'un dossier ou d'un site : son icône si on la connaît, sinon un
 * pictogramme ; une app sans icône n'a que son nom. */
export function appImage(target: {
  kind: string;
  icon: string | null;
}): Pick<WheelItem, "icon" | "glyph"> {
  if (target.icon) return { icon: target.icon };
  if (target.kind === "url") return { glyph: "globe" };
  return target.kind === "folder" ? { glyph: "folder" } : {};
}

/** Parts de la roue des apps, à partir des apps choisies dans les réglages. `badges` : pastille
 * de notifications de chaque app (macOS), dans le même ordre. */
export function appItems(
  apps: readonly (AppView | null)[],
  badges: readonly (string | null)[] = [],
): WheelItem[] {
  return Array.from({ length: slotCount(apps) }, (_, index) => {
    const app = apps[index];
    if (!app) return { id: `app-${index}`, label: "+", action: t("wheel.addApp"), empty: true };
    return {
      id: `app-${index}`,
      label: app.name,
      action: t("wheel.open", { name: app.name }),
      ...appImage(app),
      badge: badges[index] ?? undefined,
    };
  });
}

/** Ce qu'annonce le centre au survol d'une destination. */
export function shareAction(target: ShareView): string {
  switch (target.kind) {
    case "service":
      return t("wheel.share.sendVia", { name: target.name });
    case "folder":
      return t("wheel.share.copyTo", { name: target.name });
    case "app":
      return t("wheel.share.copyFor", { name: target.name });
    case "system":
      return t("wheel.share.system");
  }
}

/** Image d'une destination : son icône, ou un pictogramme pour le menu de partage du système et
 * pour un dossier sans icône. */
export function shareImage(target: ShareView): Pick<WheelItem, "icon" | "glyph"> {
  return target.kind === "system" ? { glyph: "share" } : appImage(target);
}

/** Parts de la roue de partage, à partir des destinations choisies dans les réglages. */
export function shareItems(targets: readonly (ShareView | null)[]): WheelItem[] {
  return Array.from({ length: slotCount(targets) }, (_, index) => {
    const target = targets[index];
    const id = `share-${index}`;
    if (!target) return { id, label: "+", action: t("wheel.addShare"), empty: true };
    return { id, label: target.name, action: shareAction(target), ...shareImage(target) };
  });
}
