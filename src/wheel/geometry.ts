// Dimensions en pixels CSS, la fenêtre fait WINDOW_SIZE × WINDOW_SIZE
export const WINDOW_SIZE = 360;
export const CENTER = WINDOW_SIZE / 2;
export const DISK_RADIUS = 165;
export const HUB_RADIUS = 54;

/** Anneau autour du centre : il montre la roue affichée, puis l'attente et l'avancement. */
export const RING_RADIUS = 60.5;
export const RING_WIDTH = 3;

/** Case d'une part : une tuile aux coins ronds, comme un segment du logo. */
const TILE_INNER = 67;
const TILE_OUTER = 161;
/** Espace laissé de chaque côté d'une case : la moitié du jeu entre deux voisines. */
const TILE_GAP = 2;
const TILE_CORNER = 9;
/** Distance du centre au contenu d'une part : un peu plus loin que le milieu de sa case, qui
 * s'élargit vers le bord. */
export const PART_ORBIT = 117;

/** Parts d'une roue de formats ; celles des apps et du partage en ont de 6 à MAX_SECTORS. */
export const SECTOR_COUNT = 6;
export const MAX_SECTORS = 10;

const sectorAngle = (count: number) => 360 / count;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** Point à `radius` du centre ; l'angle est en degrés, 0 en haut, sens horaire. */
export function polar(radius: number, degrees: number): [number, number] {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return [CENTER + radius * Math.cos(radians), CENTER + radius * Math.sin(radians)];
}

/** Part située sous un point de la fenêtre, ou `null` dans le cercle central et hors du disque. */
export function sectorAt(x: number, y: number, count = SECTOR_COUNT): number | null {
  const dx = x - CENTER;
  const dy = y - CENTER;
  const distance = Math.hypot(dx, dy);
  if (distance < HUB_RADIUS || distance > DISK_RADIUS) return null;
  const degrees = (toDegrees(Math.atan2(dx, -dy)) + 360) % 360;
  return Math.round(degrees / sectorAngle(count)) % count;
}

export function isInsideDisk(x: number, y: number): boolean {
  return Math.hypot(x - CENTER, y - CENTER) <= DISK_RADIUS;
}

export function isInsideHub(x: number, y: number): boolean {
  return Math.hypot(x - CENTER, y - CENTER) < HUB_RADIUS;
}

/** Angle du milieu de la part `index`, en degrés depuis le haut. */
export function sectorCenterAngle(index: number, count = SECTOR_COUNT): number {
  return index * sectorAngle(count);
}

/** Position du contenu de la part `index`. */
export function partCenter(index: number, count = SECTOR_COUNT): [number, number] {
  return polar(PART_ORBIT, sectorCenterAngle(index, count));
}

const point = (radius: number, degrees: number) =>
  polar(radius, degrees)
    .map((value) => value.toFixed(2))
    .join(" ");

/** Arc de cercle à `radius` du centre, de l'angle `from` à l'angle `to` : dans le sens horaire,
 * ou en sens inverse si `to` est avant `from`. */
export function arcPath(radius: number, from: number, to: number): string {
  const large = Math.abs(to - from) > 180 ? 1 : 0;
  const sweep = to >= from ? 1 : 0;
  return `M ${point(radius, from)} A ${radius} ${radius} 0 ${large} ${sweep} ${point(radius, to)}`;
}

/** Tracé SVG de la case `index` : un secteur aux bords parallèles à ceux de ses voisines, et aux
 * coins arrondis. */
export function tilePath(index: number, count = SECTOR_COUNT): string {
  // Une seule part (une roue personnalisée qui commence) : la couronne entière, qu'un arc de
  // 360° ne sait pas tracer. Deux demi-cercles dehors, deux dedans en sens inverse pour le trou
  if (count < 2) {
    const ring = (radius: number, sweep: 0 | 1) => {
      const arc = `A ${radius} ${radius} 0 1 ${sweep}`;
      return `M ${point(radius, 0)} ${arc} ${point(radius, 180)} ${arc} ${point(radius, 0)} Z`;
    };
    return `${ring(TILE_OUTER, 1)} ${ring(TILE_INNER, 0)}`;
  }
  const middle = sectorCenterAngle(index, count);
  const half = sectorAngle(count) / 2;
  // À une distance constante du bord, et non à un angle constant : le jeu entre deux cases
  // garde la même largeur du centre au bord
  const edge = (radius: number, side: 1 | -1) =>
    middle + side * (half - toDegrees(Math.asin(TILE_GAP / radius)));
  const along = (radius: number) => toDegrees(TILE_CORNER / radius);
  const [outerStart, outerEnd] = [edge(TILE_OUTER, -1), edge(TILE_OUTER, 1)];
  const [innerStart, innerEnd] = [edge(TILE_INNER, -1), edge(TILE_INNER, 1)];
  const nearOuter = TILE_OUTER - TILE_CORNER;
  const nearInner = TILE_INNER + TILE_CORNER;
  return [
    `M ${point(TILE_OUTER, outerStart + along(TILE_OUTER))}`,
    `A ${TILE_OUTER} ${TILE_OUTER} 0 0 1 ${point(TILE_OUTER, outerEnd - along(TILE_OUTER))}`,
    `Q ${point(TILE_OUTER, outerEnd)} ${point(nearOuter, edge(nearOuter, 1))}`,
    `L ${point(nearInner, edge(nearInner, 1))}`,
    `Q ${point(TILE_INNER, innerEnd)} ${point(TILE_INNER, innerEnd - along(TILE_INNER))}`,
    `A ${TILE_INNER} ${TILE_INNER} 0 0 0 ${point(TILE_INNER, innerStart + along(TILE_INNER))}`,
    `Q ${point(TILE_INNER, innerStart)} ${point(nearInner, edge(nearInner, -1))}`,
    `L ${point(nearOuter, edge(nearOuter, -1))}`,
    `Q ${point(TILE_OUTER, outerStart)} ${point(TILE_OUTER, outerStart + along(TILE_OUTER))}`,
    "Z",
  ].join(" ");
}

/** Rayon du repère d'une part qui ouvre d'autres choix, près de son bord extérieur. */
const EDGE_RADIUS = TILE_OUTER - 6;
/** Moitié de la longueur de ce repère, en degrés. */
const MARK_HALF = 4;

/** Repère d'une part où rester ouvre d'autres choix : un trait court sur son bord. */
export function moreMarkPath(index: number, count = SECTOR_COUNT): string {
  const middle = sectorCenterAngle(index, count);
  return arcPath(EDGE_RADIUS, middle - MARK_HALF, middle + MARK_HALF);
}

/** Le même trait une fois plein, en deux moitiés parties du milieu : il s'allonge jusqu'aux
 * coins de la case pendant qu'on reste dessus. */
export function edgeArcs(index: number, count = SECTOR_COUNT): [string, string] {
  const middle = sectorCenterAngle(index, count);
  const half = sectorAngle(count) / 2 - toDegrees((TILE_GAP + TILE_CORNER) / EDGE_RADIUS);
  return [
    arcPath(EDGE_RADIUS, middle, middle + half),
    arcPath(EDGE_RADIUS, middle, middle - half),
  ];
}

/** Espace libre d'une case à la hauteur `y`, en gardant `margin` pixels de ses bords : ses
 * limites à gauche et à droite, en pixels depuis le centre de la roue, comme `y`. `null` si la
 * case n'a pas cette hauteur. */
export function tileSpan(
  index: number,
  count: number,
  y: number,
  margin: number,
): [number, number] | null {
  const outer = TILE_OUTER - margin;
  if (Math.abs(y) >= outer) return null;
  let right = Math.sqrt(outer ** 2 - y ** 2);
  let left = -right;
  const middle = (sectorCenterAngle(index, count) * Math.PI) / 180;
  const inner = TILE_INNER + margin;
  if (Math.abs(y) < inner) {
    // À la hauteur du centre, la case est toute d'un côté
    const hole = Math.sqrt(inner ** 2 - y ** 2);
    if (Math.sin(middle) > 0.01) left = Math.max(left, hole);
    else if (Math.sin(middle) < -0.01) right = Math.min(right, -hole);
    else return null;
  }
  if (count > 1) {
    for (const side of [-1, 1]) {
      // Le bord passe par le centre : la distance d'un point à ce bord est linéaire en x
      const angle = middle + (side * Math.PI) / count;
      const slope = -side * Math.cos(angle);
      const offset = -side * Math.sin(angle) * y - (TILE_GAP + margin);
      if (Math.abs(slope) < 1e-6) {
        if (offset < 0) return null;
      } else if (slope > 0) left = Math.max(left, -offset / slope);
      else right = Math.min(right, -offset / slope);
    }
  }
  return left < right ? [left, right] : null;
}
