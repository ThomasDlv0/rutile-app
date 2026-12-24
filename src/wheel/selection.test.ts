import { describe, expect, it } from "vitest";
import type { FileInfo } from "../ipc";
import { appItems, formatsFor, shareItems } from "./formats";
import { CENTER, polar } from "./geometry";
import {
  digitSector,
  disabledFormats,
  hubFor,
  hubText,
  nextMode,
  preferredMode,
  stepSector,
  usableSector,
} from "./selection";

const file = (
  name: string,
  format: FileInfo["format"],
  video: FileInfo["video"] = null,
): FileInfo => ({ path: `/images/${name}`, name, format, video });

const photo = file("photo.png", "png");
const clip = file("clip.mov", null, "mov");
const animation = file("chat.gif", "gif");
const images = formatsFor("image");
const videos = formatsFor("video");
const apps = appItems([
  { path: "/Applications/Signal.app", name: "Signal", kind: "app", icon: null },
  null,
  null,
  null,
  null,
  null,
]);
const share = shareItems([
  { kind: "service", id: "com.apple.share.AirDrop.send", name: "AirDrop", icon: null },
  { kind: "folder", path: "/Drive", name: "Google Drive", icon: null },
  { kind: "app", path: "/Applications/Signal.app", name: "Signal", icon: null },
  null,
  null,
  null,
]);

describe("disabledFormats", () => {
  it("grise le format d'origine", () => {
    expect([...disabledFormats([photo], "image")]).toEqual(["png"]);
    expect([...disabledFormats([clip], "video")]).toEqual(["mov"]);
  });

  it("ne grise rien pour un format absent de la roue", () => {
    expect(disabledFormats([file("a.bmp", "bmp")], "image").size).toBe(0);
    expect(disabledFormats([file("a.avi", null, "avi")], "video").size).toBe(0);
  });

  it("ne grise rien pour des formats différents", () => {
    expect(disabledFormats([photo, file("b.jpg", "jpeg")], "image").size).toBe(0);
  });

  it("grise tout si rien n'est convertible dans ce mode", () => {
    expect(disabledFormats([file("notes.txt", null)], "image").size).toBe(6);
    expect(disabledFormats([photo], "video").size).toBe(6);
    expect(disabledFormats([clip], "image").size).toBe(6);
  });

  it("un GIF animé se convertit aussi en vidéo, sauf vers le GIF", () => {
    expect([...disabledFormats([animation], "video")]).toEqual(["gif"]);
  });
});

describe("preferredMode", () => {
  it("suit la nature des fichiers", () => {
    expect(preferredMode([clip])).toBe("video");
    expect(preferredMode([photo])).toBe("image");
  });

  it("ne tranche pas pour un mélange, un GIF ou rien", () => {
    expect(preferredMode([photo, clip])).toBeNull();
    expect(preferredMode([animation])).toBeNull();
    expect(preferredMode([])).toBeNull();
  });
});

describe("usableSector", () => {
  it("refuse la part du format grisé", () => {
    const [x, y] = polar(120, 0);
    expect(usableSector(x, y, new Set(), images)).toBe(0);
    expect(usableSector(x, y, new Set(["png"]), images)).toBeNull();
    expect(usableSector(x, y, new Set(["png"]), videos)).toBe(0);
  });
});

describe("hubText", () => {
  it("affiche le nom d'un fichier seul", () => {
    expect(hubText([photo], "image")?.label).toBe("photo.png");
  });

  it("compte plusieurs fichiers", () => {
    const text = hubText([photo, file("b.png", "png")], "image");
    expect(text?.label).toBe("2 fichiers");
    expect(text?.title).toBe("photo.png\nb.png");
  });

  it("signale un fichier qui ne convient pas au mode", () => {
    expect(hubText([file("notes.txt", null)], "image")?.hint).toBe("Format non pris en charge");
    expect(hubText([photo], "video")?.hint).toBe("Ce n'est pas une vidéo");
  });
});

describe("hubFor", () => {
  const disabled = disabledFormats([photo], "image");

  it("annonce l'action de la part survolée", () => {
    expect(hubFor(polar(120, 60), disabled, [photo], true, "image", images, null)).toEqual({
      label: "Convertir en JPEG",
      tone: "action",
    });
    expect(hubFor(polar(120, 300), new Set(), [clip], false, "video", videos, null)?.label).toBe(
      "Extraire le son en MP3",
    );
  });

  it("explique pourquoi le format d'origine est grisé", () => {
    expect(hubFor(polar(120, 0), disabled, [photo], true, "image", images, null)?.label).toBe(
      "Déjà en PNG",
    );
  });

  it("le centre annule pendant un glisser, sinon il annonce la roue suivante", () => {
    const center: [number, number] = [CENTER, CENTER];
    expect(hubFor(center, disabled, [photo], true, "image", images, "video")?.label).toBe(
      "Relâcher ici pour annuler",
    );
    expect(hubFor(center, disabled, [photo], false, "image", images, "video")?.label).toBe(
      "Passer en vidéo",
    );
    expect(hubFor(center, new Set(), [], false, "video", videos, "apps")?.label).toBe(
      "Passer aux apps",
    );
    // Une seule roue active : le centre ne propose rien
    expect(hubFor(center, new Set(), [], false, "apps", apps, null)).toBeNull();
  });

  it("revient au nom du fichier hors des parts", () => {
    expect(hubFor(null, disabled, [photo], true, "image", images, null)?.label).toBe("photo.png");
  });

  it("la roue des apps ouvre, ouvre avec, ou propose d'ajouter", () => {
    const top = polar(120, 0);
    expect(hubFor(top, new Set(), [], false, "apps", apps, null)?.label).toBe("Ouvrir Signal");
    expect(hubFor(top, new Set(), [photo], true, "apps", apps, null)?.label).toBe(
      "Ouvrir avec Signal",
    );
    expect(hubFor(polar(120, 60), new Set(), [], false, "apps", apps, null)?.label).toBe(
      "Ajouter une app",
    );
  });
});

describe("nextMode", () => {
  it("suit l'ordre des réglages et revient au début", () => {
    expect(nextMode(["apps", "image", "video"], "apps")).toBe("image");
    expect(nextMode(["apps", "image", "video"], "video")).toBe("apps");
  });

  it("ne change rien avec une seule roue", () => {
    expect(nextMode(["apps"], "apps")).toBeNull();
  });

  it("revient à la roue précédente avec un pas de -1", () => {
    expect(nextMode(["apps", "image", "video"], "image", -1)).toBe("apps");
    expect(nextMode(["apps", "image", "video"], "apps", -1)).toBe("video");
  });

  it("mène à la première roue quand celle affichée n'est plus proposée", () => {
    // Une roue personnalisée réservée à d'autres fichiers que ceux qui viennent d'arriver
    expect(nextMode(["apps", "image"], "custom:pdf")).toBe("apps");
    expect(nextMode(["apps"], "custom:pdf", -1)).toBe("apps");
    expect(nextMode([], "apps")).toBeNull();
  });

  it("passe par les roues personnalisées comme par les autres", () => {
    expect(nextMode(["apps", "custom:mix", "image"], "apps")).toBe("custom:mix");
    expect(nextMode(["apps", "custom:mix", "image"], "custom:mix")).toBe("image");
  });
});

describe("roue personnalisée", () => {
  const items = [
    { id: "custom-0-0", label: "Mail", action: "Ouvrir Mail", dragAction: "Ouvrir avec Mail" },
    { id: "custom-0-1", label: "PNG", action: "Convertir en PNG" },
  ];
  const onMail: [number, number] = [180, 60];
  const center: [number, number] = [180, 180];

  it("annonce l'ouverture d'un fichier glissé sur une app", () => {
    expect(hubFor(onMail, new Set(), [], false, "custom:mix", items, null)?.label).toBe(
      "Ouvrir Mail",
    );
    expect(hubFor(onMail, new Set(), [photo], true, "custom:mix", items, null)?.label).toBe(
      "Ouvrir avec Mail",
    );
  });

  it("nomme une part grisée, et dit qu'elle n'est pas pour ces fichiers", () => {
    const disabled = new Set(["custom-0-0"]);
    expect(hubFor(onMail, disabled, [photo], false, "custom:mix", items, null)).toEqual({
      label: "Mail",
      tone: "muted",
      hint: "Pas pour ces fichiers",
    });
  });

  it("présente un groupe par son nom, puis par son contenu", () => {
    const groups = [{ id: "files", label: "Fichiers", action: "ZIP, PDF, renommer…", group: true }];
    expect(hubFor(onMail, new Set(), [], false, "actions", groups, null)).toEqual({
      label: "Fichiers",
      tone: "action",
      hint: "ZIP, PDF, renommer…",
    });
  });

  it("nomme la roue personnalisée où mène le centre", () => {
    const hub = (name?: string) =>
      hubFor(center, new Set(), [], false, "apps", items, "custom:mix", null, false, name);
    expect(hub("Boulot")?.label).toBe("Passer à Boulot");
    expect(hub()?.label).toBe("Passer à ma roue");
  });

  it("n'y grise aucun format : ses parts ont leurs propres règles", () => {
    expect(disabledFormats([photo], "custom:mix").size).toBe(0);
    expect(hubText([file("notes.txt", null)], "custom:mix")?.hint).toBeUndefined();
  });
});

describe("disabledFormats sur les roues des apps et de partage", () => {
  it("ne grise jamais rien", () => {
    expect(disabledFormats([file("notes.txt", null)], "apps").size).toBe(0);
    expect(disabledFormats([file("notes.txt", null)], "share").size).toBe(0);
  });
});

describe("roue de partage", () => {
  it("annonce ce que fait chaque destination", () => {
    const at = (angle: number) =>
      hubFor(polar(120, angle), new Set(), [photo], true, "share", share, null)?.label;
    expect(at(0)).toBe("Envoyer par AirDrop");
    expect(at(60)).toBe("Copier dans Google Drive");
    expect(at(120)).toBe("Copier pour Signal");
    expect(at(180)).toBe("Ajouter un partage");
  });

  it("garde le nom du fichier, quel qu'il soit, hors des parts", () => {
    expect(hubFor(null, new Set(), [file("notes.txt", null)], false, "share", share, null)).toEqual({
      label: "notes.txt",
      tone: "file",
      title: "notes.txt",
      hint: undefined,
    });
  });

  it("pendant un glisser, le centre propose de rester pour basculer", () => {
    const center: [number, number] = [CENTER, CENTER];
    expect(hubFor(center, new Set(), [photo], true, "image", images, "video", "share")).toEqual({
      label: "Restez pour partager",
      tone: "action",
      hint: "Relâchez pour annuler",
    });
    expect(hubFor(center, new Set(), [photo], true, "share", share, null, "image")?.label).toBe(
      "Restez pour convertir",
    );
    expect(hubFor(center, new Set(), [photo], true, "share", share, null)?.label).toBe(
      "Relâcher ici pour annuler",
    );
  });

  it("le centre y mène depuis la roue précédente", () => {
    const center: [number, number] = [CENTER, CENTER];
    expect(hubFor(center, new Set(), [], false, "apps", apps, "share")?.label).toBe(
      "Passer au partage",
    );
  });
});

describe("appItems", () => {
  const app = (name: string) => ({
    path: `/Applications/${name}.app`,
    name,
    kind: "app" as const,
    icon: null,
  });

  it("garde six parts au moins, et une par emplacement au-delà", () => {
    expect(appItems([app("Signal")])).toHaveLength(6);
    expect(appItems(Array.from({ length: 9 }, (_, i) => app(`App ${i}`)))).toHaveLength(9);
    expect(appItems(Array.from({ length: 14 }, (_, i) => app(`App ${i}`)))).toHaveLength(10);
  });

  it("pose la pastille de chaque app, et rien sur une part vide", () => {
    const items = appItems([app("Signal"), null, app("Mail")], ["3", "1", null]);
    expect(items[0].badge).toBe("3");
    expect(items[1].empty).toBe(true);
    expect(items[1].badge).toBeUndefined();
    expect(items[2].badge).toBeUndefined();
  });

  it("annonce le menu de partage du système", () => {
    const [item] = shareItems([{ kind: "system", name: "Partager…", icon: null }]);
    expect(item.action).toBe("Partager avec…");
    expect(item.glyph).toBe("share");
  });
});

describe("stepSector", () => {
  it("part du haut vers la droite, ou de la dernière part vers la gauche", () => {
    expect(stepSector(null, 1, new Set(), images)).toBe(0);
    expect(stepSector(null, -1, new Set(), images)).toBe(images.length - 1);
  });

  it("fait le tour de la roue dans les deux sens", () => {
    expect(stepSector(2, 1, new Set(), images)).toBe(3);
    expect(stepSector(images.length - 1, 1, new Set(), images)).toBe(0);
    expect(stepSector(0, -1, new Set(), images)).toBe(images.length - 1);
  });

  it("saute les formats grisés", () => {
    const disabled = disabledFormats([photo], "image");
    const png = images.findIndex((format) => format.id === "png");
    expect(stepSector(png - 1, 1, disabled, images)).toBe(png + 1);
  });

  it("ne trouve rien quand tout est grisé", () => {
    const all = new Set(images.map((format) => format.id));
    expect(stepSector(null, 1, all, images)).toBeNull();
  });
});

describe("digitSector", () => {
  it("numérote les parts depuis le haut, le 0 pour la dixième", () => {
    expect(digitSector("Digit1", 6)).toBe(0);
    expect(digitSector("Numpad6", 6)).toBe(5);
    expect(digitSector("Digit0", 10)).toBe(9);
  });

  it("ignore les chiffres sans part et les autres touches", () => {
    expect(digitSector("Digit7", 6)).toBeNull();
    expect(digitSector("Digit0", 6)).toBeNull();
    expect(digitSector("KeyA", 6)).toBeNull();
  });
});
