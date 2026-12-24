/** Création et nom des roues de l'utilisateur. */

import { t } from "../i18n";
import type { CustomWheel } from "../ipc";

/** Premier identifiant libre, comme Rust les attribue : « r1 », « r2 »… */
function freshId(wheels: readonly CustomWheel[]): string {
  for (let number = 1; ; number++) {
    const id = `r${number}`;
    if (!wheels.some((wheel) => wheel.id === id)) return id;
  }
}

/** Nom donné à une roue toute neuve : « Ma roue », « Ma roue 2 »… */
function defaultName(wheels: number): string {
  return wheels === 0
    ? t("settings.custom.defaultName")
    : t("settings.custom.defaultNumbered", { number: String(wheels + 1) });
}

/** Ce nom est-il l'un de ceux que Rutile donne aux roues neuves ? */
export function isDefaultName(name: string): boolean {
  const mark = "\u0001";
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const numbered = escape(t("settings.custom.defaultNumbered", { number: mark })).replace(mark, "\\d+");
  return name === t("settings.custom.defaultName") || new RegExp(`^${numbered}$`).test(name);
}

/** Une roue neuve et vide, à la suite des autres. */
export const newWheel = (wheels: readonly CustomWheel[]): CustomWheel => ({
  id: freshId(wheels),
  name: defaultName(wheels.length),
  enabled: true,
  parts: [],
  extensions: [],
});
