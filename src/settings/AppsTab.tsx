import { useState } from "react";
import { t } from "../i18n";
import type { AppKind, CustomPart, Settings, SettingsView } from "../ipc";
import { appItems } from "../wheel/formats";
import type { Change, Errors } from "./controls";
import { PartPicker } from "./PartPicker";
import { BuiltinHiddenNotice } from "./shared";
import { SlotsEditor } from "./SlotsEditor";

/** Ce qu'on peut poser sur la roue des apps. */
const APP_KINDS = ["app", "folder", "url"] as const;

export function AppsTab({
  view,
  errors,
  change,
}: {
  view: SettingsView;
  errors: Errors;
  change: Change;
}) {
  const { settings } = view;
  // Part dont on choisit le contenu ; égale au nombre de parts, elle s'ajoute à la roue
  const [picking, setPicking] = useState<number | null>(null);
  const setApps = (apps: Settings["apps"]) => change("apps", { apps });
  const place = (slot: number, part: CustomPart) => {
    const apps = [...settings.apps];
    apps[slot] = { path: part.value, name: part.name, kind: part.kind as AppKind };
    setApps(apps);
  };
  const replaced = picking === null ? null : (settings.apps[picking] ?? null);

  return (
    <>
      <BuiltinHiddenNotice settings={settings} mode="apps" change={change} />
      <SlotsEditor
        mode="apps"
        settings={settings}
        items={appItems(view.apps)}
        slots={settings.apps}
        hint={(slot) =>
          slot.kind === "app"
            ? undefined
            : t(slot.kind === "folder" ? "settings.kind.folder" : "settings.kind.url")
        }
        error={errors.apps ?? errors.wheels}
        onChange={setApps}
        onPick={setPicking}
      />
      {picking !== null && (
        <PartPicker
          title={
            replaced
              ? t("settings.common.changeItem", { name: replaced.name })
              : t("settings.common.newPart")
          }
          kinds={APP_KINDS}
          current={replaced && { kind: replaced.kind, name: replaced.name, value: replaced.path }}
          windowLayout
          onPick={(part) => {
            place(picking, part);
            setPicking(null);
          }}
          onCancel={() => setPicking(null)}
        />
      )}
    </>
  );
}
