import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { type MessageKey, t } from "../i18n";
import {
  pickApp,
  pickShareFolder,
  shareChoices,
  type Settings,
  type SettingsView,
  type ShareChoice,
  type ShareTarget,
} from "../ipc";
import { shareImage, shareItems } from "../wheel/formats";
import type { Change, Errors } from "./controls";
import { PartIcon } from "./parts";
import { PREVIEW_CHOICES } from "./preview";
import { BuiltinHiddenNotice, targetOf } from "./shared";
import { Sheet, SheetGroup, SheetItem } from "./Sheet";
import { SlotsEditor } from "./SlotsEditor";

/** Ce que fait une destination, sous son nom. */
const SHARE_KINDS: Record<ShareTarget["kind"], MessageKey> = {
  service: "settings.share.kind.service",
  folder: "settings.share.kind.folder",
  app: "settings.share.kind.app",
  system: "settings.share.kind.system",
};

export function ShareTab({
  view,
  errors,
  change,
}: {
  view: SettingsView;
  errors: Errors;
  change: Change;
}) {
  const { settings } = view;
  // Part dont on choisit la destination ; égale au nombre de parts, elle s'ajoute à la roue
  const [picking, setPicking] = useState<number | null>(null);
  const setShare = (share: Settings["share"]) => change("share", { share });
  const place = (slot: number, target: ShareTarget) => {
    const share = [...settings.share];
    share[slot] = target;
    setShare(share);
  };

  return (
    <>
      <BuiltinHiddenNotice settings={settings} mode="share" change={change} />
      <SlotsEditor
        mode="share"
        settings={settings}
        items={shareItems(view.share)}
        slots={settings.share}
        hint={(target) => t(SHARE_KINDS[target.kind])}
        note={t("settings.share.note", { paste: view.platform === "macos" ? "⌘V" : "Ctrl+V" })}
        error={errors.share ?? errors.wheels}
        onChange={setShare}
        onPick={setPicking}
      />
      {picking !== null && (
        <SharePicker
          onPick={(target) => {
            place(picking, target);
            setPicking(null);
          }}
          onCancel={() => setPicking(null)}
        />
      )}
    </>
  );
}

/** Feuille de choix d'une destination : services, dossiers synchronisés, messageries, ou un
 * dossier et une app quelconques. */
function SharePicker({
  onPick,
  onCancel,
}: {
  onPick: (target: ShareTarget) => void;
  onCancel: () => void;
}) {
  const [choices, setChoices] = useState<ShareChoice[] | null>(isTauri() ? null : PREVIEW_CHOICES);
  // Lues une fois à l'ouverture : les icônes des services prennent un instant
  useEffect(() => {
    if (isTauri()) void shareChoices().then(setChoices);
  }, []);

  const groups = new Map<string, ShareChoice[]>();
  for (const choice of choices ?? []) {
    groups.set(choice.group, [...(groups.get(choice.group) ?? []), choice]);
  }

  const pickFolder = async () => {
    const folder = isTauri() ? await pickShareFolder() : null;
    if (folder) onPick(targetOf(folder));
  };
  const pickMessagingApp = async () => {
    const app = isTauri() ? await pickApp() : null;
    if (app) onPick({ kind: "app", path: app.path, name: app.name });
  };

  return (
    <Sheet title={t("settings.share.sheet.title")} onClose={onCancel}>
      {choices === null && <p className="sheet-empty">{t("settings.share.sheet.searching")}</p>}
      {[...groups].map(([group, items]) => (
        <SheetGroup key={group} title={group}>
          {items.map((choice) => (
            <SheetItem
              key={
                choice.kind === "service"
                  ? choice.id
                  : choice.kind === "system"
                    ? "system"
                    : choice.path
              }
              icon={<PartIcon item={{ label: choice.name, ...shareImage(choice) }} />}
              label={choice.name}
              onClick={() => onPick(targetOf(choice))}
            />
          ))}
        </SheetGroup>
      ))}
      <SheetGroup title={t("settings.share.sheet.misc")}>
        <SheetItem
          icon={<PartIcon item={{ label: "", glyph: "folder" }} />}
          label={t("settings.share.sheet.folder")}
          onClick={() => void pickFolder()}
        />
        <SheetItem
          icon={<PartIcon item={{ label: "", glyph: "message" }} />}
          label={t("settings.share.sheet.messaging")}
          onClick={() => void pickMessagingApp()}
        />
      </SheetGroup>
    </Sheet>
  );
}
