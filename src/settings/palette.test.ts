import { describe, expect, it } from "vitest";
import { actionCatalog } from "../wheel/actions";
import { isHexColor } from "../wheel/color";
import { OUTPUT_FORMATS, VIDEO_FORMATS } from "../wheel/formats";
import { COLORFUL, PALETTE, paletteOf } from "./palette";

describe("paletteOf", () => {
  it("reconnaît la palette neutre et la palette en couleur", () => {
    expect(paletteOf({})).toBe("neutral");
    expect(paletteOf({ ...COLORFUL })).toBe("colorful");
  });

  it("ne range pas les couleurs de l'utilisateur dans une palette", () => {
    expect(paletteOf({ png: "#3b82f6" })).toBeNull();
    expect(paletteOf({ ...COLORFUL, png: "#ec4899" })).toBeNull();
  });
});

describe("COLORFUL", () => {
  it("donne une couleur à chaque format et à chaque part de la roue Actions", () => {
    const parts = [...OUTPUT_FORMATS, ...VIDEO_FORMATS, ...actionCatalog({ windowLayout: true })];
    for (const { id } of parts) expect(COLORFUL[id], id).toSatisfy(isHexColor);
  });

  it("n'emploie que des couleurs proposées", () => {
    const offered = PALETTE.map(({ color }) => color);
    for (const color of Object.values(COLORFUL)) expect(offered).toContain(color);
  });
});
