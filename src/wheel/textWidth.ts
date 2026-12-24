/** Taille de référence de la mesure ; une largeur est proportionnelle à la taille du texte. */
const SIZE = 12;
/** Largeur d'un caractère quand le texte ne se mesure pas (hors d'un navigateur). */
const CHAR = 0.58;

let canvas: CanvasRenderingContext2D | null = null;

/** Largeur d'un texte de la roue, en demi-gras de `size` pixels. */
export function textWidth(text: string, size: number): number {
  if (!canvas && typeof document !== "undefined") {
    canvas = document.createElement("canvas").getContext("2d");
    if (canvas) canvas.font = `600 ${SIZE}px ${getComputedStyle(document.body).fontFamily}`;
  }
  const width = canvas ? canvas.measureText(text).width : text.length * CHAR * SIZE;
  return (width * size) / SIZE;
}

/** Largeur du mot le plus long d'un texte : il ne se coupe pas. */
export const widestWord = (text: string, size: number): number =>
  Math.max(...text.split(/\s+/).map((word) => textWidth(word, size)));
