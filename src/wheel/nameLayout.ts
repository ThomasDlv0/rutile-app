import { CENTER, PART_ORBIT, polar, sectorCenterAngle, tileSpan } from "./geometry";
import { textWidth } from "./textWidth";

// Mesures d'un nom, comme `.part-name` dans wheel.css
const SIZE = 13;
const MIN_SIZE = 10;
const LINE = 16;
/** Espace gardé entre un nom et le bord de sa case. */
const MARGIN = 3;
/** Un nom trop long, même écrit plus petit, mord d'autant sur sa marge au lieu d'être coupé. */
const TOLERANCE = 2;
/** Largeur au-delà de laquelle un nom n'a plus besoin de place. */
const ENOUGH = 88;
/** Un nom ne s'éloigne du milieu de sa case que s'il y gagne vraiment. */
const MAX_SHIFT = 14;
const SHIFT_COST = 0.8;

type Lines = 1 | 2;

/** Place d'un nom centré en (`x`, `y`), en pixels depuis le centre de la roue. */
function widthAt(index: number, count: number, x: number, y: number, lines: Lines): number {
  const half = (lines * LINE) / 2;
  const spans = [y - half, y + half].map((row) => tileSpan(index, count, row, MARGIN));
  return spans.reduce(
    (width, span) => (span ? Math.min(width, 2 * (x - span[0]), 2 * (span[1] - x)) : 0),
    ENOUGH,
  );
}

/** Où un nom a le plus de place, près du milieu de sa case. Un secteur est plus étroit d'un
 * côté, et le nom est écrit droit. */
function nameCenter(index: number, count: number): [number, number] {
  const [px, py] = polar(PART_ORBIT, sectorCenterAngle(index, count));
  const [x0, y0] = [px - CENTER, py - CENTER];
  let best: [number, number] = [x0, y0];
  let bestScore = -Infinity;
  for (let dx = -MAX_SHIFT; dx <= MAX_SHIFT; dx++) {
    for (let dy = -MAX_SHIFT; dy <= MAX_SHIFT; dy++) {
      const width = widthAt(index, count, x0 + dx, y0 + dy, 1);
      const score = width - SHIFT_COST * Math.hypot(dx, dy);
      if (score > bestScore + 1e-9) {
        bestScore = score;
        best = [x0 + dx, y0 + dy];
      }
    }
  }
  return best;
}

/** Largeur qu'il faut à un nom écrit sur deux lignes, coupé au mieux entre ses mots ; infinie
 * s'il n'en a qu'un. */
function twoLineWidth(name: string): number {
  const words = name.trim().split(/\s+/);
  const cuts = words.slice(1).map((_, index) => {
    const lines = [words.slice(0, index + 1), words.slice(index + 1)];
    return Math.max(...lines.map((line) => textWidth(line.join(" "), SIZE)));
  });
  return Math.min(...cuts);
}

export interface NameLayout {
  /** Milieu du nom, en pixels de la roue. */
  x: number;
  y: number;
  width: number;
  size: number;
  lines: Lines;
}

const layouts = new Map<string, NameLayout>();

/** Place d'un nom seul dans sa part, faute d'image : sur une ligne s'il y tient, sinon là où il
 * s'écrit le plus grand, sur une ligne ou sur deux. */
export function nameLayout(name: string, index: number, count: number): NameLayout {
  const key = `${index}/${count}/${name}`;
  const known = layouts.get(key);
  if (known) return known;
  const [x, y] = nameCenter(index, count);
  const fits = ([1, 2] as const).map((lines) => {
    const width = widthAt(index, count, x, y, lines);
    const needed = lines === 1 ? textWidth(name, SIZE) : twoLineWidth(name);
    return { lines, width, size: Math.min((SIZE * width) / needed, SIZE) };
  });
  const best = fits[1].size > fits[0].size ? fits[1] : fits[0];
  const layout = {
    x: CENTER + x,
    y: CENTER + y,
    width: best.width + 2 * TOLERANCE,
    size: Math.max(best.size, MIN_SIZE),
    lines: best.lines,
  };
  layouts.set(key, layout);
  return layout;
}
