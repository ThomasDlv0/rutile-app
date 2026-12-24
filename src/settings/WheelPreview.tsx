import { useState } from "react";
import type { Settings, WheelBorder } from "../ipc";
import type { Mode, WheelItem } from "../wheel/formats";
import { WINDOW_SIZE } from "../wheel/geometry";
import { type Point, partText, usableSector } from "../wheel/selection";
import { Wheel } from "../wheel/Wheel";

/** Taille de l'aperçu par rapport à la vraie roue. */
const PREVIEW_SCALE = 0.68;

const NOTHING_DISABLED = new Set<string>();

/** Allure de la roue choisie dans les réglages. */
export interface WheelLook {
  accent: string | null;
  border: WheelBorder;
  /** Couleur du contour « color ». */
  borderColor: string | null;
  glass: boolean;
}

export const lookOf = (settings: Settings): WheelLook => ({
  accent: settings.highlightColor,
  border: settings.wheelBorder,
  borderColor: settings.wheelBorderColor ?? settings.highlightColor,
  glass: settings.wheelGlass,
});

/** Roue réduite, telle qu'elle s'affichera. Le survol y fonctionne comme sur la vraie ; un clic
 * sur une part est rendu à la page qui la montre. */
export function WheelPreview({
  mode,
  title,
  items,
  look,
  lit = null,
  namesOnly = false,
  onPart,
}: {
  mode: Mode;
  /** Nom d'une roue personnalisée, affiché au centre. */
  title?: string;
  items: readonly WheelItem[];
  look: WheelLook;
  /** Part gardée allumée quand la souris est ailleurs. */
  lit?: number | null;
  /** Le centre donne le nom de la part allumée, au lieu de ce qu'elle fera. */
  namesOnly?: boolean;
  onPart: (index: number) => void;
}) {
  const [pointer, setPointer] = useState<Point | null>(null);
  const shown = (pointer && usableSector(...pointer, NOTHING_DISABLED, items)) ?? lit;
  const item = shown === null ? undefined : items[shown];
  const size = WINDOW_SIZE * PREVIEW_SCALE;
  return (
    <div className="wheel-preview" style={{ width: size, height: size }}>
      <div style={{ transform: `scale(${PREVIEW_SCALE})`, transformOrigin: "top left" }}>
        <Wheel
          phase="open"
          mode={mode}
          next={null}
          title={title}
          items={items}
          disabled={NOTHING_DISABLED}
          highlighted={shown}
          hub={
            item ? { ...(namesOnly ? { label: item.label } : partText(item)), tone: "action" } : null
          }
          work={null}
          dwelling={false}
          dwellMs={1000}
          accent={look.accent}
          border={look.border}
          borderColor={look.borderColor}
          glass={look.glass ? "css" : "off"}
          scale={PREVIEW_SCALE}
          onPointer={setPointer}
          onSelect={onPart}
          onOutsideClick={() => {}}
          onToggleMode={() => {}}
        />
      </div>
    </div>
  );
}
