/** Couleurs proposées dans les réglages. */

import type { MessageKey } from "../i18n";

/** Couleurs proposées d'un clic. Toute autre se choisit dans le sélecteur du système. */
export const PALETTE: { color: string; name: MessageKey }[] = [
  { color: "#3b82f6", name: "settings.colors.palette.blue" },
  { color: "#0d9488", name: "settings.colors.palette.turquoise" },
  { color: "#16a34a", name: "settings.colors.palette.green" },
  { color: "#f2b705", name: "settings.colors.palette.yellow" },
  { color: "#f97316", name: "settings.colors.palette.orange" },
  { color: "#e5484d", name: "settings.colors.palette.red" },
  { color: "#ec4899", name: "settings.colors.palette.pink" },
  { color: "#8b5cf6", name: "settings.colors.palette.purple" },
  { color: "#64748b", name: "settings.colors.palette.slate" },
];

/** Une couleur par part, pour qui préfère une roue en couleur : celles de Rutile jusqu'à la
 * version 1.5. */
export const COLORFUL: Readonly<Record<string, string>> = {
  png: "#3b82f6",
  jpeg: "#f97316",
  webp: "#16a34a",
  avif: "#8b5cf6",
  svg: "#f2b705",
  ico: "#64748b",
  mp4: "#3b82f6",
  webm: "#16a34a",
  mov: "#64748b",
  mkv: "#8b5cf6",
  gif: "#ec4899",
  mp3: "#f97316",
  "action-capture": "#3b82f6",
  "action-text": "#16a34a",
  "action-color": "#ec4899",
  "action-files": "#f97316",
  "action-image": "#8b5cf6",
  "action-video": "#e5484d",
  "action-windows": "#64748b",
  "action-apps": "#0d9488",
  "action-custom": "#f2b705",
};

export type PaletteChoice = "neutral" | "colorful";

/** Palette à laquelle correspondent ces couleurs, `null` si l'utilisateur a fait la sienne. */
export function paletteOf(colors: Readonly<Record<string, string>>): PaletteChoice | null {
  const ids = Object.keys(colors);
  if (ids.length === 0) return "neutral";
  const colorful = Object.entries(COLORFUL);
  const same = ids.length === colorful.length && colorful.every(([id, color]) => colors[id] === color);
  return same ? "colorful" : null;
}
