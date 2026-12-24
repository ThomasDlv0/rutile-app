/** Morceaux partagés par plusieurs pages de réglages. */

import { t } from "../i18n";
import type { FileKind, Settings, SettingsView, ShareTarget, ShareView } from "../ipc";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { FILE_KIND_LABELS } from "../wheel/actions";
import type { BuiltinMode } from "../wheel/formats";
import type { Change } from "./controls";
import { viewsOf } from "./parts";

export const FILE_KINDS = Object.keys(FILE_KIND_LABELS) as FileKind[];

/** Les fenêtres se rangent sur ce système : pas sous Wayland. */
export const canPlaceWindows = (view: SettingsView): boolean =>
  view.platform !== "linux" || !view.wayland;

/** Destination à enregistrer, sans ce qui ne sert qu'à l'affichage. */
export function targetOf(view: ShareView): ShareTarget {
  switch (view.kind) {
    case "service":
      return { kind: "service", id: view.id, name: view.name };
    case "folder":
      return { kind: "folder", path: view.path, name: view.name };
    case "app":
      return { kind: "app", path: view.path, name: view.name };
    case "system":
      return { kind: "system", name: view.name };
  }
}

export function withMode(settings: Settings, mode: BuiltinMode, enabled: boolean): Settings["modes"] {
  return settings.modes.map((entry) => (entry.id === mode ? { ...entry, enabled } : entry));
}

/** Ce que Rust répondra à ces réglages, autant qu'on puisse le dire d'avance : la fenêtre
 * n'attend pas sa réponse, et les icônes déjà connues suivent leur app ou leur destination. */
export function expectedView(view: SettingsView, settings: Settings): SettingsView {
  const sameTarget = (a: ShareTarget, b: ShareTarget) =>
    JSON.stringify(a) === JSON.stringify(b);
  return {
    ...view,
    settings,
    apps: settings.apps.map(
      (slot) =>
        slot && {
          ...slot,
          icon: view.apps.find((known) => known?.path === slot.path)?.icon ?? null,
        },
    ),
    share: settings.share.map(
      (target) =>
        target && {
          ...target,
          icon:
            view.share.find((known) => known && sameTarget(targetOf(known), target))?.icon ?? null,
        },
    ),
    custom: viewsOf(settings.customWheels, view.custom),
  };
}

/** Rappel en tête de la page d'une roue masquée, avec de quoi l'afficher. */
export function HiddenNotice({ onShow }: { onShow: () => void }) {
  return (
    <div className="notice" role="status">
      <Icon name="hidden" size={18} />
      <p>{t("settings.wheels.hidden")}</p>
      <Button onClick={onShow}>{t("settings.wheels.show")}</Button>
    </div>
  );
}

/** Le même rappel, pour une roue de Rutile. */
export function BuiltinHiddenNotice({
  settings,
  mode,
  change,
}: {
  settings: Settings;
  mode: BuiltinMode;
  change: Change;
}) {
  if (settings.modes.some((entry) => entry.id === mode && entry.enabled)) return null;
  return <HiddenNotice onShow={() => change("wheels", { modes: withMode(settings, mode, true) })} />;
}
