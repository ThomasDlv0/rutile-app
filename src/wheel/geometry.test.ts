import { describe, expect, it } from "vitest";
import {
  CENTER,
  DISK_RADIUS,
  HUB_RADIUS,
  PART_ORBIT,
  edgeArcs,
  partCenter,
  polar,
  sectorAt,
  tilePath,
  tileSpan,
} from "./geometry";
import { shortenMiddle } from "./fileName";
import { nameLayout } from "./nameLayout";

describe("sectorAt", () => {
  it("trouve la part sous chaque bouton", () => {
    for (let index = 0; index < 6; index++) {
      const [x, y] = polar(120, index * 60);
      expect(sectorAt(x, y)).toBe(index);
    }
  });

  it("change de part de chaque côté d'une séparation", () => {
    const [x1, y1] = polar(120, 29);
    const [x2, y2] = polar(120, 31);
    expect(sectorAt(x1, y1)).toBe(0);
    expect(sectorAt(x2, y2)).toBe(1);
  });

  it("revient à la première part juste avant le haut", () => {
    const [x, y] = polar(120, 355);
    expect(sectorAt(x, y)).toBe(0);
  });

  it("suit le nombre de parts d'une roue d'apps ou de partage", () => {
    for (const count of [8, 10]) {
      for (let index = 0; index < count; index++) {
        const [x, y] = partCenter(index, count);
        expect(sectorAt(x, y, count)).toBe(index);
      }
    }
    const [x, y] = polar(120, 40);
    expect(sectorAt(x, y, 6)).toBe(1);
    expect(sectorAt(x, y, 10)).toBe(1);
    expect(sectorAt(x, y, 8)).toBe(1);
  });

  it("ignore le cercle central et l'extérieur du disque", () => {
    expect(sectorAt(CENTER, CENTER)).toBeNull();
    expect(sectorAt(CENTER, CENTER - HUB_RADIUS + 1)).toBeNull();
    expect(sectorAt(CENTER, CENTER - DISK_RADIUS - 1)).toBeNull();
    expect(sectorAt(0, 0)).toBeNull();
  });
});

describe("shortenMiddle", () => {
  it("garde les noms courts intacts", () => {
    expect(shortenMiddle("photo.png", 22)).toBe("photo.png");
  });

  it("coupe au milieu en gardant l'extension", () => {
    const short = shortenMiddle("vacances-ete-2026-plage-coucher.jpeg", 22);
    expect(short).toHaveLength(22);
    expect(short.endsWith(".jpeg")).toBe(true);
    expect(short).toContain("…");
  });
});

describe("roue à une seule part", () => {
  it("occupe tout le disque", () => {
    for (const angle of [0, 90, 180, 270]) {
      const [x, y] = polar(120, angle);
      expect(sectorAt(x, y, 1)).toBe(0);
    }
    expect(partCenter(0, 1)).toEqual(polar(PART_ORBIT, 0));
  });

  it("se trace en couronne entière, sans arc qui revient sur lui-même", () => {
    const path = tilePath(0, 1);
    // Deux contours fermés (l'extérieur et le trou du centre), de deux demi-cercles chacun
    expect(path.match(/M /g)).toHaveLength(2);
    expect(path.match(/A /g)).toHaveLength(4);
    expect(path).not.toContain("NaN");
    // Une part parmi d'autres reste un secteur
    expect(tilePath(0, 6).match(/A /g)).toHaveLength(2);
  });
});

describe("cases", () => {
  it("se tracent quel que soit le nombre de parts", () => {
    for (let count = 1; count <= 10; count++) {
      for (let index = 0; index < count; index++) {
        expect(tilePath(index, count)).not.toContain("NaN");
        expect(edgeArcs(index, count).join()).not.toContain("NaN");
      }
    }
  });

  it("s'élargissent vers le bord, et sont vides hors du disque", () => {
    const [left, right] = tileSpan(0, 10, -140, 0)!;
    const [innerLeft, innerRight] = tileSpan(0, 10, -90, 0)!;
    expect(right - left).toBeGreaterThan(innerRight - innerLeft);
    expect(left).toBeCloseTo(-right);
    expect(tileSpan(0, 10, -DISK_RADIUS, 0)).toBeNull();
    // La case du haut n'existe pas à la hauteur du centre, ni dessous
    expect(tileSpan(0, 10, 0, 0)).toBeNull();
    expect(tileSpan(0, 10, 120, 0)).toBeNull();
  });
});

describe("contenu d'une part", () => {
  it("laisse de l'air autour d'une image", () => {
    for (const [count, image] of [[2, 50], [6, 50], [7, 46], [8, 46], [9, 40], [10, 40]]) {
      for (let index = 0; index < count; index++) {
        const [x, y] = partCenter(index, count).map((value) => value - CENTER);
        for (const row of [y - image / 2, y, y + image / 2]) {
          const [left, right] = tileSpan(index, count, row, 6)!;
          expect(x - image / 2, `${index}/${count}`).toBeGreaterThanOrEqual(left);
          expect(x + image / 2, `${index}/${count}`).toBeLessThanOrEqual(right);
        }
      }
    }
  });

  it("garde un nom dans sa case, avec de la place pour l'écrire", () => {
    for (const count of [1, 2, 6, 7, 8, 9, 10]) {
      for (let index = 0; index < count; index++) {
        const { x, y, width } = nameLayout("Notes", index, count);
        expect(sectorAt(x, y, count), `${index}/${count}`).toBe(index);
        expect(width, `${index}/${count}`).toBeGreaterThan(60);
      }
    }
  });

  it("place les noms symétriquement de part et d'autre de la roue", () => {
    for (const count of [6, 8, 9, 10]) {
      for (let index = 1; index < count / 2; index++) {
        const right = nameLayout("Notes", index, count);
        const left = nameLayout("Notes", count - index, count);
        expect(right.x - CENTER).toBeCloseTo(CENTER - left.x);
        expect(right.y).toBeCloseTo(left.y);
      }
    }
  });

  it("écrit un long nom sur deux lignes entre ses mots, ou plus petit", () => {
    expect(nameLayout("Mail", 0, 10)).toMatchObject({ lines: 1, size: 13 });
    expect(nameLayout("Google Drive", 0, 10)).toMatchObject({ lines: 2, size: 13 });
    // Trois mots, sur deux lignes seulement : un peu plus petits
    const split = nameLayout("Mon site web", 0, 10);
    expect(split.lines).toBe(2);
    expect(split.size).toBeGreaterThan(11);
    const shrunk = nameLayout("Calendriers", 0, 10);
    expect(shrunk.lines).toBe(1);
    expect(shrunk.size).toBeLessThan(13);
    expect(shrunk.size).toBeGreaterThanOrEqual(10);
  });
});
