import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { type MessageKey, t } from "../i18n";
import {
  allowDockBadges,
  dockBadgesAllowed,
  openPermissionSettings,
  type SettingsView,
} from "../ipc";
import { Button } from "../ui/Button";
import { Row, Section, Status } from "./controls";

const FINDER_STATUS: Record<
  NonNullable<SettingsView["finderPermission"]>,
  { text: MessageKey; tone: "good" | "bad" | "neutral" }
> = {
  granted: { text: "settings.permission.granted", tone: "good" },
  denied: { text: "settings.permission.denied", tone: "bad" },
  notAsked: { text: "settings.permission.notAsked", tone: "neutral" },
  unknown: { text: "settings.permission.unknown", tone: "neutral" },
};

type Pane = Parameters<typeof openPermissionSettings>[0];

function OpenPane({ pane }: { pane: Pane }) {
  return (
    <Button onClick={() => void openPermissionSettings(pane)}>
      {t("settings.common.openSettings")}
    </Button>
  );
}

/** Tout ce que macOS demande d'autoriser, au même endroit, et à quoi cela sert. */
export function Permissions({ view }: { view: SettingsView }) {
  const { finderPermission: finder, dockAccess } = view;
  if (view.platform !== "macos") return null;
  return (
    <Section title={t("settings.general.permissions.title")}>
      {finder && (
        <Row label={t("settings.permission.finder")} hint={t("settings.permission.finderHint")}>
          {finder === "denied" && <OpenPane pane="automation" />}
          <Status tone={FINDER_STATUS[finder].tone}>{t(FINDER_STATUS[finder].text)}</Status>
        </Row>
      )}
      {dockAccess !== null && <AccessibilityRow initial={dockAccess} />}
      <Row label={t("settings.permission.screen")} hint={t("settings.permission.screenHint")}>
        <OpenPane pane="screen" />
      </Row>
    </Section>
  );
}

/** L'autorisation Accessibilité : ranger les fenêtres des autres apps, et lire les pastilles que
 * le Dock garde pour les apps fermées. */
function AccessibilityRow({ initial }: { initial: boolean }) {
  const [allowed, setAllowed] = useState(initial);
  // Demandée une fois : si macOS ne la propose plus, il reste les Réglages Système
  const [asked, setAsked] = useState(false);

  // De retour des Réglages Système, l'autorisation a pu changer
  useEffect(() => {
    if (!isTauri()) return;
    const refresh = () => void dockBadgesAllowed().then((value) => setAllowed(value === true));
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);

  const ask = async () => {
    setAsked(true);
    setAllowed(isTauri() ? await allowDockBadges() : false);
  };

  return (
    <Row
      label={t("settings.permission.accessibility")}
      hint={t("settings.permission.accessibilityHint")}
    >
      {allowed ? (
        <Status tone="good">{t("settings.permission.granted")}</Status>
      ) : asked ? (
        <OpenPane pane="accessibility" />
      ) : (
        <Button onClick={() => void ask()}>{t("settings.permission.allow")}</Button>
      )}
    </Row>
  );
}
