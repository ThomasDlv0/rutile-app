import { describe, expect, it } from "vitest";
import {
  DARK_INK,
  DEFAULT_ACCENT,
  LIGHT_INK,
  contrast,
  isHexColor,
  readableFill,
  readableTint,
} from "./color";

const PICKED = ["#3b82f6", "#f97316", "#16a34a", "#8b5cf6", "#6b7280", "#ec4899", "#0b0b0b"];
const BRIGHT = ["#f2b705", "#ffffff", "#a3e635"];
/** Fond d'une part au repos (`--tile` dans wheel.css). */
const TILE = "#2b2826";

describe("readableFill", () => {
  it("garde lisible le texte d'une part allumée, quelle que soit la couleur choisie", () => {
    for (const color of [DEFAULT_ACCENT, ...PICKED, ...BRIGHT]) {
      const { background, ink } = readableFill(color);
      expect(contrast(background, ink), color).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("laisse telle quelle une couleur où du blanc se lit déjà", () => {
    expect(readableFill(DEFAULT_ACCENT)).toEqual({ background: DEFAULT_ACCENT, ink: LIGHT_INK });
  });

  it("garde l'éclat d'une couleur claire, avec un texte foncé", () => {
    for (const color of BRIGHT) {
      expect(readableFill(color)).toEqual({ background: color, ink: DARK_INK });
    }
  });
});

describe("readableTint", () => {
  it("se lit toujours sur une part au repos", () => {
    for (const color of [...PICKED, ...BRIGHT]) {
      expect(contrast(readableTint(color), TILE), color).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("ne touche pas une couleur assez claire", () => {
    expect(readableTint("#f2b705")).toBe("#f2b705");
  });
});

describe("contrast", () => {
  it("vaut 21 entre le noir et le blanc", () => {
    expect(contrast("#000000", "#ffffff")).toBeCloseTo(21);
  });
});

describe("isHexColor", () => {
  it("n'accepte que #rrggbb", () => {
    expect(isHexColor("#2F7CF6")).toBe(true);
    expect(isHexColor("#fff")).toBe(false);
    expect(isHexColor("bleu")).toBe(false);
  });
});
