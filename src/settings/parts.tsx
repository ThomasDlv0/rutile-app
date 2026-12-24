import { t } from "../i18n";
import type { CustomPart, CustomWheel, CustomWheelView } from "../ipc";
import { Icon } from "../ui/Icon";
import { readableFill } from "../wheel/color";
import type { ActionNode } from "../wheel/actions";
import type { WheelItem } from "../wheel/formats";

/** Image d'une part dans une liste : l'icône de l'app ou du site, sinon son pictogramme, à la
 * couleur choisie pour elle. */
export function PartIcon({
  item,
}: {
  item: Pick<WheelItem, "label" | "icon" | "glyph" | "format" | "color" | "empty">;
}) {
  if (item.icon) return <img className="part-icon" src={item.icon} alt="" />;
  const glyph = item.empty ? "plus" : item.format ? "convert" : item.glyph;
  const fill = item.color ? readableFill(item.color) : null;
  return (
    <span
      className="part-icon"
      data-empty={item.empty || undefined}
      style={fill ? { background: fill.background, color: fill.ink } : undefined}
      aria-hidden="true"
    >
      {glyph ? <Icon name={glyph} size={18} /> : [...item.label][0]?.toUpperCase()}
    </span>
  );
}

/** Ce qu'est une part, sous son nom dans la liste. */
export function partHint(part: CustomPart, node: ActionNode | undefined): string {
  switch (part.kind) {
    case "app":
      return t("settings.kind.app");
    case "folder":
      return t("settings.kind.folder");
    case "url":
      return part.value.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
    case "convert":
      return node?.action ?? t("settings.kind.convert");
    case "action":
      return node?.action ?? t("settings.kind.action");
    case "shortcut":
      return t("settings.parts.shortcut", { value: part.value });
    case "command":
      return t("settings.parts.command", { value: part.value });
  }
}

/** Roues personnalisées telles que la roue les affiche. Rust ne fournit les icônes qu'après
 * l'enregistrement : d'ici là, une part garde celle qu'on lui connaît dans `known`. */
export function viewsOf(
  wheels: readonly CustomWheel[],
  known: readonly CustomWheelView[] = [],
): CustomWheelView[] {
  const icons = known.flatMap((wheel) => wheel.parts).filter((part) => part.icon !== null);
  return wheels.map((wheel) => ({
    id: wheel.id,
    name: wheel.name,
    extensions: wheel.extensions,
    parts: wheel.parts.map((part) => ({
      name: part.name,
      kind: part.kind,
      value: part.kind === "convert" || part.kind === "action" ? part.value : null,
      icon: icons.find(({ kind, name }) => kind === part.kind && name === part.name)?.icon ?? null,
      color: part.color ?? null,
    })),
  }));
}
