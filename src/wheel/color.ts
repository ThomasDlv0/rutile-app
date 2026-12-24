/** Couleurs choisies dans les réglages, rendues lisibles : sur la roue, une couleur teinte le
 * pictogramme d'une part au repos, et devient son fond quand elle s'allume. */

/** Le cuivre de Rutile, couleur d'une part allumée tant qu'aucune autre n'est choisie : le même
 * que `--accent` dans `ui/tokens.css`. */
export const DEFAULT_ACCENT = "#c94d18";
export const LIGHT_INK = "#ffffff";
export const DARK_INK = "#1d1a18";
/** Fond d'une part au repos, comme `--tile` dans `wheel.css`. */
const TILE = "#2b2826";
/** Contraste d'un petit texte, au sens des WCAG. */
const MIN_CONTRAST = 4.5;
/** Au-delà de cette luminance (un jaune, un vert clair), le texte passe au foncé : assombrir la
 * couleur jusqu'à y lire du blanc la rendrait méconnaissable. */
const BRIGHT = 0.45;
const MIX_STEP = 0.02;

export function isHexColor(value: string): boolean {
  return /^#[0-9a-f]{6}$/i.test(value);
}

function channels(hex: string): [number, number, number] {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff];
}

/** Luminance relative, au sens des WCAG. */
export function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

function mix(from: string, to: string, amount: number): string {
  const target = channels(to);
  const mixed = channels(from).map((value, index) =>
    Math.round(value + (target[index] - value) * amount),
  );
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

/** Rapproche `color` de `toward` juste assez pour qu'elle se détache de `against`. */
function untilReadable(color: string, toward: string, against: string): string {
  let result = color;
  for (let amount = MIX_STEP; contrast(result, against) < MIN_CONTRAST && amount <= 1; amount += MIX_STEP) {
    result = mix(color, toward, amount);
  }
  return result;
}

/** Fond d'une part allumée, et son texte. La couleur reste telle quelle si du blanc s'y lit,
 * sinon elle fonce un peu ; une couleur claire garde son éclat et prend un texte foncé. */
export function readableFill(color: string): { background: string; ink: string } {
  if (luminance(color) > BRIGHT) return { background: color, ink: DARK_INK };
  return { background: untilReadable(color, "#000000", LIGHT_INK), ink: LIGHT_INK };
}

/** Teinte du pictogramme et du nom d'une part au repos : la couleur, éclaircie s'il le faut pour
 * se lire sur le fond sombre de la roue. */
export function readableTint(color: string): string {
  return untilReadable(color, "#ffffff", TILE);
}
