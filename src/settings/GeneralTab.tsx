import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { LANGUAGES, type MessageKey, languageName, setLanguage, t } from "../i18n";
import {
  UPDATE_PROGRESS_EVENT,
  checkUpdate,
  installUpdate,
  setLaunchAtLogin,
  type SettingsView,
  type UpdateStatus,
} from "../ipc";
import { Button, IconButton } from "../ui/Button";
import { Keys, keysOf } from "../ui/Keys";
import { recordShortcut } from "./accelerator";
import {
  type Change,
  type Errors,
  Row,
  Section,
  Select,
  Slider,
  TextWithCode,
  Toggle,
} from "./controls";
import { Permissions } from "./Permissions";

export function GeneralTab({
  view,
  errors,
  setErrors,
  setView,
  change,
}: {
  view: SettingsView;
  errors: Errors;
  setErrors: (update: (current: Errors) => Errors) => void;
  setView: (view: SettingsView) => void;
  change: Change;
}) {
  const { settings } = view;
  const isMac = view.platform === "macos";

  const toggleLaunchAtLogin = async (enabled: boolean) => {
    setErrors((current) => ({ ...current, startup: undefined }));
    try {
      const applied = isTauri() ? await setLaunchAtLogin(enabled) : enabled;
      setView({ ...view, launchAtLogin: applied });
    } catch (error) {
      setErrors((current) => ({ ...current, startup: String(error) }));
    }
  };

  return (
    <>
      <Section title={t("settings.general.open.title")} error={errors.shortcut ?? errors.shake}>
        {view.shortcutsSupported ? (
          <Row
            label={t("settings.general.shortcut.label")}
            hint={isMac ? t("settings.general.shortcut.hintMac") : undefined}
          >
            {settings.shortcut !== view.defaultShortcut && (
              <IconButton
                icon="undo"
                label={t("settings.general.shortcut.default")}
                onClick={() => change("shortcut", { shortcut: view.defaultShortcut })}
              />
            )}
            <ShortcutRecorder
              label={view.shortcutLabel}
              modifiersHint={t(
                isMac
                  ? "settings.general.shortcut.modifiersMac"
                  : "settings.general.shortcut.modifiersOther",
              )}
              onRecord={(shortcut) => change("shortcut", { shortcut })}
            />
          </Row>
        ) : (
          <Row
            label={t("settings.general.shortcut.label")}
            hint={
              <TextWithCode
                text={(command) => t("settings.general.shortcut.wayland", { command })}
                code="rutile --open"
              />
            }
          />
        )}
        <Row
          label={t("settings.general.shake.title")}
          hint={t(view.wayland ? "settings.general.shake.hintWayland" : "settings.general.shake.hint")}
        >
          <Toggle
            checked={settings.shakeEnabled}
            label={t("settings.general.shake.title")}
            onChange={(shakeEnabled) => change("shake", { shakeEnabled })}
          />
        </Row>
        {settings.shakeEnabled && (
          <Row label={t("settings.general.shake.sensitivity")}>
            <Slider
              label={t("settings.general.shake.sensitivityAria")}
              value={settings.shakeSensitivity}
              min={1}
              max={10}
              ends={[t("settings.general.shake.firm"), t("settings.general.shake.light")]}
              onCommit={(shakeSensitivity) => change("shake", { shakeSensitivity })}
            />
          </Row>
        )}
      </Section>

      <Section
        title={t("settings.general.app.title")}
        error={errors.language ?? errors.startup ?? errors.updates}
      >
        <LanguageRow view={view} change={change} />
        <Row label={t("settings.general.startup.label")}>
          <Toggle
            checked={view.launchAtLogin}
            label={t("settings.general.startup.label")}
            onChange={(enabled) => void toggleLaunchAtLogin(enabled)}
          />
        </Row>
        <Row label={t("settings.updates.auto")} hint={t("settings.updates.autoHint")}>
          <Toggle
            checked={settings.autoUpdate}
            label={t("settings.updates.auto")}
            onChange={(autoUpdate) => change("updates", { autoUpdate })}
          />
        </Row>
        <VersionRow version={view.version} />
      </Section>

      <Permissions view={view} />
      <KeyboardHelp />
    </>
  );
}

/** Langue de Rutile : celle du système par défaut, ou une autre au choix. Chaque langue est
 * nommée dans la sienne, pour qu'on retrouve la sienne même sans comprendre la langue en cours. */
function LanguageRow({ view, change }: { view: SettingsView; change: Change }) {
  const system = "system";
  return (
    <Row label={t("settings.language.title")}>
      <Select
        label={t("settings.language.title")}
        value={view.settings.language ?? system}
        options={[
          {
            value: system,
            label: t("settings.language.system", { name: languageName(view.systemLanguage) }),
          },
          ...LANGUAGES.map(({ code, name }) => ({ value: code as string, label: name, lang: code })),
        ]}
        onChange={(value) => {
          const next = value === system ? null : value;
          change("language", { language: next });
          // Dans un navigateur, Rust n'est pas là pour annoncer la nouvelle langue
          if (!isTauri()) setLanguage(next ?? view.systemLanguage);
        }}
      />
    </Row>
  );
}

/** Où en est la recherche ou l'installation d'une mise à jour. */
type UpdateState =
  | { step: "idle" }
  | { step: "checking" }
  | { step: "done"; status: UpdateStatus }
  | { step: "installing"; progress: number | null }
  | { step: "failed"; message: string };

function updateText(state: UpdateState): string | undefined {
  switch (state.step) {
    case "idle":
      return undefined;
    case "checking":
      return t("settings.updates.searching");
    case "installing":
      return state.progress === null
        ? t("settings.updates.downloading")
        : t("settings.updates.progress", { percent: Math.round(state.progress * 100) });
    case "failed":
      return state.message;
    case "done":
      return state.status.available
        ? t("settings.updates.available", { version: state.status.available })
        : t("settings.updates.upToDate");
  }
}

/** Version installée, recherche et installation d'une mise à jour. */
function VersionRow({ version }: { version: string }) {
  const [state, setState] = useState<UpdateState>({ step: "idle" });

  // L'avancement arrive pendant le téléchargement ; Rutile redémarre ensuite
  useEffect(() => {
    if (!isTauri()) return;
    const unlisten = listen<number>(UPDATE_PROGRESS_EVENT, ({ payload }) =>
      setState({ step: "installing", progress: payload }),
    );
    return () => void unlisten.then((stop) => stop());
  }, []);

  const check = async () => {
    setState({ step: "checking" });
    try {
      const status = isTauri()
        ? await checkUpdate()
        : { current: version, available: "9.9.0", notes: null };
      setState({ step: "done", status });
    } catch (error) {
      setState({ step: "failed", message: String(error) });
    }
  };

  const install = async () => {
    setState({ step: "installing", progress: null });
    try {
      if (isTauri()) await installUpdate();
    } catch (error) {
      setState({ step: "failed", message: String(error) });
    }
  };

  const available = state.step === "done" ? state.status.available : null;
  return (
    <Row label={t("settings.updates.version", { version })} hint={updateText(state)}>
      {available ? (
        <Button variant="primary" onClick={() => void install()}>
          {t("settings.updates.install", { version: available })}
        </Button>
      ) : (
        <Button
          disabled={state.step === "checking" || state.step === "installing"}
          onClick={() => void check()}
        >
          {t("settings.updates.check")}
        </Button>
      )}
    </Row>
  );
}

/** Bouton qui enregistre la combinaison pressée ; Échap annule. */
function ShortcutRecorder({
  label,
  modifiersHint,
  onRecord,
}: {
  label: string;
  modifiersHint: string;
  onRecord: (shortcut: string) => void;
}) {
  const [recording, setRecording] = useState(false);
  const [needsModifier, setNeedsModifier] = useState(false);

  useEffect(() => {
    if (!recording) return;
    const onKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.code === "Escape") {
        setRecording(false);
        return;
      }
      const recorded = recordShortcut(event);
      if (recorded.kind === "waiting") return;
      if (recorded.kind === "needsModifier") {
        setNeedsModifier(true);
        return;
      }
      setRecording(false);
      onRecord(recorded.accelerator);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [recording, onRecord]);

  return (
    <button
      type="button"
      className="shortcut"
      data-recording={recording || undefined}
      aria-label={
        recording ? undefined : `${t("settings.general.shortcut.label")} : ${label}`
      }
      aria-live="polite"
      onClick={() => {
        setNeedsModifier(false);
        setRecording(!recording);
      }}
      onBlur={() => setRecording(false)}
    >
      {!recording ? (
        <Keys keys={keysOf(label)} />
      ) : needsModifier ? (
        modifiersHint
      ) : (
        t("settings.general.shortcut.recording")
      )}
    </button>
  );
}

const KEYBOARD: { keys: string[]; name?: MessageKey; does: MessageKey }[] = [
  { keys: ["←", "→"], does: "settings.keys.choose" },
  { keys: ["↵"], does: "settings.keys.run" },
  { keys: ["1", "…", "9"], does: "settings.keys.direct" },
  { keys: ["↑", "↓"], does: "settings.keys.switch" },
  { keys: [], name: "settings.keys.escape", does: "settings.keys.close" },
];

/** Ce que font les touches, une fois la roue ouverte. */
function KeyboardHelp() {
  return (
    <Section title={t("settings.keys.title")}>
      <dl className="key-help">
        {KEYBOARD.map(({ keys, name, does }) => (
          <div key={does}>
            <dt>
              <Keys keys={name ? [t(name)] : keys} />
            </dt>
            <dd>{t(does)}</dd>
          </div>
        ))}
      </dl>
    </Section>
  );
}
