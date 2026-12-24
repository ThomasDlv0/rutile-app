import { useEffect, useState, type ReactNode } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { GemIcon } from "../GemIcon";
import { type MessageKey, t } from "../i18n";
import { closeWelcome, getSettings, type SettingsView } from "../ipc";
import { PREVIEW } from "../settings/preview";
import { Button } from "../ui/Button";
import { Icon, type IconName } from "../ui/Icon";
import { Keys, keysOf } from "../ui/Keys";
import "./welcome.css";

const TRAY: Record<string, MessageKey> = {
  macos: "welcome.tray.macos",
  windows: "welcome.tray.windows",
  linux: "welcome.tray.linux",
};

/** Fenêtre d'accueil, au premier lancement : comment ouvrir la roue et où sont les réglages. */
export function WelcomeApp() {
  const [view, setView] = useState<SettingsView | null>(isTauri() ? null : PREVIEW);
  useEffect(() => {
    if (isTauri()) void getSettings().then(setView);
  }, []);
  if (!view) return null;
  const { platform } = view;
  const finish = (tryWheel: boolean) => {
    if (isTauri()) void closeWelcome(tryWheel);
  };

  return (
    <main className="welcome" data-preview={!isTauri() || undefined}>
      <header>
        <GemIcon size={64} />
        <h1>{t("welcome.title")}</h1>
        <p>{t("welcome.subtitle")}</p>
      </header>

      <ul>
        <Step icon="keyboard" title={t("welcome.open.title")} text={t("welcome.open.text")}>
          <Keys keys={keysOf(view.shortcutLabel)} />
        </Step>
        <Step icon="shake" title={t("welcome.shake.title")} text={t("welcome.shake.text")} />
        <Step icon="wheel" title={t("welcome.center.title")} text={t("welcome.center.text")} />
        <Step
          icon="sliders"
          title={t("welcome.tray.title")}
          text={t(TRAY[platform] ?? "welcome.tray.linux")}
        />
      </ul>

      <footer>
        {platform === "macos" && <p>{t("welcome.permissions")}</p>}
        <Button large onClick={() => finish(false)}>
          {t("welcome.later")}
        </Button>
        <Button large variant="primary" onClick={() => finish(true)}>
          {t("welcome.try")}
        </Button>
      </footer>
    </main>
  );
}

/** Un geste à connaître ; à droite, les touches qui le font. */
function Step({
  icon,
  title,
  text,
  children,
}: {
  icon: IconName;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <li>
      <span className="welcome-icon">
        <Icon name={icon} />
      </span>
      <div>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
      {children}
    </li>
  );
}
