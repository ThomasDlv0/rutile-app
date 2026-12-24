import { describe, expect, it } from "vitest";
import {
  OUTPUT_FORMATS,
  type WheelItem,
  appImage,
  hasVariants,
  itemKind,
  shareImage,
  variantItems,
} from "./formats";

describe("variantes d'un format", () => {
  it("proposent qualité et taille aux formats avec perte, la taille seule au PNG", () => {
    const [png, , webp] = OUTPUT_FORMATS;
    expect(variantItems(webp).map((item) => item.id)).toEqual([
      "webp:best",
      "webp:light",
      "webp:fullHd",
      "webp:half",
    ]);
    expect(variantItems(png).map((item) => item.id)).toEqual(["png:fullHd", "png:half"]);
  });

  it("n'existent pas pour le SVG ni l'ICO", () => {
    expect(hasVariants("svg")).toBe(false);
    expect(hasVariants("ico")).toBe(false);
    expect(hasVariants("jpeg")).toBe(true);
  });

  it("gardent la couleur de leur format", () => {
    const webp = { ...OUTPUT_FORMATS[2], color: "#123456" };
    expect(variantItems(webp).every((item) => item.color === "#123456")).toBe(true);
  });
});

describe("ce que montre une part", () => {
  const kinds = (items: WheelItem[]) => items.map((item) => itemKind(item, items));

  it("est son image, ou son nom si elle n'en a pas", () => {
    expect(
      kinds([
        { id: "png", label: "PNG", format: true },
        { id: "zip", label: "ZIP", glyph: "zip" },
        { id: "mail", label: "Mail", icon: "data:mail" },
        { id: "outil", label: "Outil" },
        { id: "libre", label: "+", empty: true },
      ]),
    ).toEqual(["format", "glyph", "icon", "name", "add"]);
  });

  it("est son nom quand une autre part a la même image", () => {
    expect(
      kinds([
        { id: "a", label: "Trier", glyph: "terminal" },
        { id: "b", label: "Envoyer", glyph: "terminal" },
        { id: "c", label: "Projets", icon: "data:dossier" },
        { id: "d", label: "Photos", icon: "data:dossier" },
        { id: "e", label: "Mail", icon: "data:mail" },
      ]),
    ).toEqual(["name", "name", "name", "name", "icon"]);
  });
});

describe("image d'une app, d'un dossier ou d'un site", () => {
  it("est son icône quand on la connaît", () => {
    expect(appImage({ kind: "url", icon: "data:site" })).toEqual({ icon: "data:site" });
  });

  it("est sinon un pictogramme, ou rien pour une app", () => {
    expect(appImage({ kind: "url", icon: null })).toEqual({ glyph: "globe" });
    expect(appImage({ kind: "folder", icon: null })).toEqual({ glyph: "folder" });
    expect(appImage({ kind: "app", icon: null })).toEqual({});
  });

  it("reste un pictogramme pour le menu de partage du système", () => {
    const target = { kind: "system" as const, name: "Partager", icon: "data:menu" };
    expect(shareImage(target)).toEqual({ glyph: "share" });
  });
});
