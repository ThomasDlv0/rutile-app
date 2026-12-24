import { useEffect, useId, useMemo, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { pickApp, pickAppFolder, sitePreview, type CustomPart, type PartKind, type SitePreview } from "../ipc";
import { t, useLanguage, type MessageKey } from "../i18n";
import { Button } from "../ui/Button";
import { Icon, type IconName } from "../ui/Icon";
import { actionChoices } from "../wheel/actions";
import { OUTPUT_FORMATS, VIDEO_FORMATS, type WheelItem } from "../wheel/formats";
import { PartIcon } from "./parts";
import { Sheet, SheetAction, SheetGroup, SheetItem } from "./Sheet";
import { siteName, webAddress } from "./web";

const KINDS: Record<PartKind, { label: MessageKey; icon: IconName }> = {
  app: { label: "settings.kind.app", icon: "apps" },
  folder: { label: "settings.kind.folder", icon: "folder" },
  url: { label: "settings.kind.url", icon: "globe" },
  convert: { label: "settings.kind.convert", icon: "convert" },
  action: { label: "settings.kind.action", icon: "bolt" },
  shortcut: { label: "settings.kind.shortcut", icon: "layers" },
  command: { label: "settings.kind.command", icon: "terminal" },
};

// Aperçu dans un navigateur, sans Tauri : de quoi essayer chaque genre de part
const PREVIEW_PICKS: Record<"app" | "folder", CustomPart> = {
  app: { kind: "app", name: "Mail", value: "/Applications/Mail.app" },
  folder: { kind: "folder", name: "Projets", value: "/Users/moi/Projets" },
};

function previewSite(address: string): Promise<SitePreview> {
  const [word] = siteName(address).split(".").slice(-2);
  const name = word.charAt(0).toUpperCase() + word.slice(1);
  return new Promise((resolve) => window.setTimeout(() => resolve({ name, icon: null }), 500));
}

/** Délai après la dernière frappe avant de demander son logo au site. */
const SITE_LOOKUP_MS = 450;

/** Feuille de choix d'une part : une app, un dossier, un site, et pour une roue personnalisée
 * une conversion, une action, un raccourci ou une commande. */
export function PartPicker({
  title,
  kinds,
  current = null,
  windowLayout,
  onPick,
  onCancel,
}: {
  title: string;
  /** Ce qu'on peut poser ici, dans l'ordre des tuiles. */
  kinds: readonly PartKind[];
  /** Part remplacée : son genre est ouvert d'emblée, ses champs repris. */
  current?: CustomPart | null;
  /** Les fenêtres se rangent sur ce système. */
  windowLayout: boolean;
  onPick: (part: CustomPart) => void;
  onCancel: () => void;
}) {
  const [kind, setKind] = useState<PartKind | null>(
    current && kinds.includes(current.kind) && current.kind !== "app" && current.kind !== "folder"
      ? current.kind
      : null,
  );

  // Une app ou un dossier se choisit dans le sélecteur du système, tout de suite
  const choose = async (chosen: PartKind) => {
    if (chosen !== "app" && chosen !== "folder") {
      setKind(chosen);
      return;
    }
    setKind(null);
    if (!isTauri()) {
      onPick(PREVIEW_PICKS[chosen]);
      return;
    }
    const picked = chosen === "app" ? await pickApp() : await pickAppFolder();
    if (picked) onPick({ kind: chosen, name: picked.name, value: picked.path });
  };

  const same = (wanted: PartKind) => (current?.kind === wanted ? current : null);

  return (
    <Sheet title={title} onClose={onCancel}>
      <div className="kinds" role="group" aria-label={t("settings.picker.kinds")}>
        {kinds.map((id) => (
          <button
            key={id}
            type="button"
            className="kind"
            aria-pressed={kind === id}
            onClick={() => void choose(id)}
          >
            <Icon name={KINDS[id].icon} size={22} />
            <span>{t(KINDS[id].label)}</span>
          </button>
        ))}
      </div>
      {kind === "url" && <SiteForm current={same("url")} onPick={onPick} />}
      {kind === "convert" && <FormatChoices onPick={onPick} />}
      {kind === "action" && <ActionChoices windowLayout={windowLayout} onPick={onPick} />}
      {kind === "shortcut" && (
        <NamedForm
          kind="shortcut"
          current={same("shortcut")}
          valueLabel={t("settings.picker.shortcut.value")}
          placeholder={t("settings.picker.shortcut.placeholder")}
          hint={t("settings.picker.shortcut.hint")}
          onPick={onPick}
        />
      )}
      {kind === "command" && (
        <NamedForm
          kind="command"
          current={same("command")}
          valueLabel={t("settings.picker.command.value")}
          placeholder={'open -a Aperçu "$1"'}
          hint={t("settings.picker.command.hint")}
          onPick={onPick}
        />
      )}
    </Sheet>
  );
}

/** Adresse d'un site : son nom et son logo arrivent pendant qu'on la tape. */
function SiteForm({
  current,
  onPick,
}: {
  current: CustomPart | null;
  onPick: (part: CustomPart) => void;
}) {
  const [address, setAddress] = useState(current?.value ?? "");
  // Tant que le nom n'est pas tapé à la main, il suit celui que donne le site. Un site ajouté
  // avant que Rutile sache le lui demander porte son adresse pour nom : il le suit aussi
  const [typedName, setTypedName] = useState<string | null>(
    current && current.name !== siteName(current.value) ? current.name : null,
  );
  const [found, setFound] = useState<{ address: string; site: SitePreview } | null>(null);
  const [looking, setLooking] = useState(false);
  const url = webAddress(address);

  useEffect(() => {
    if (!url) {
      setLooking(false);
      return;
    }
    let stale = false;
    setLooking(true);
    const timer = window.setTimeout(() => {
      (isTauri() ? sitePreview(url) : previewSite(url))
        .then((site) => !stale && setFound({ address: url, site }))
        .catch(() => {})
        .finally(() => !stale && setLooking(false));
    }, SITE_LOOKUP_MS);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [url]);

  const site = url && found?.address === url ? found.site : null;
  const name = typedName ?? site?.name ?? (url ? siteName(url) : "");
  const form = useId();

  return (
    <form
      id={form}
      className="picker"
      onSubmit={(event) => {
        event.preventDefault();
        if (!url) return;
        onPick({ kind: "url", name: name.trim() || siteName(url), value: url });
      }}
    >
      <label className="picker-field">
        <span>{t("settings.picker.address")}</span>
        <input
          className="field"
          placeholder="youtube.com"
          autoFocus
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={address}
          onChange={(event) => setAddress(event.target.value)}
        />
      </label>
      <label className="picker-field">
        <span>{t("settings.picker.partName")}</span>
        <input
          className="field"
          placeholder={t("settings.picker.namePlaceholder")}
          maxLength={40}
          disabled={!url}
          value={name}
          onChange={(event) => setTypedName(event.target.value)}
        />
      </label>
      <div className="picker-hint">
        <span className="picker-logo" data-looking={looking || undefined}>
          <PartIcon item={{ label: name, icon: site?.icon ?? undefined, glyph: "globe" }} />
        </span>
        <p>
          {t(
            looking
              ? "settings.picker.site.looking"
              : site && !site.icon
                ? "settings.picker.site.noLogo"
                : "settings.picker.site.hint",
          )}
        </p>
      </div>
      <SheetAction>
        <Button submit form={form} variant="primary" disabled={!url}>
          {t(current ? "settings.common.save" : "settings.common.add")}
        </Button>
      </SheetAction>
    </form>
  );
}

/** Les formats des roues Images et Vidéos. */
function FormatChoices({ onPick }: { onPick: (part: CustomPart) => void }) {
  const groups: { title: string; formats: readonly WheelItem[] }[] = [
    { title: t("settings.picker.formats.images"), formats: OUTPUT_FORMATS },
    { title: t("settings.picker.formats.videos"), formats: VIDEO_FORMATS },
  ];
  return (
    <div className="picker">
      {groups.map(({ title, formats }) => (
        <SheetGroup key={title} title={title}>
          <div className="format-choices">
            {formats.map((format) => (
              <Button
                key={format.id}
                title={format.action ?? t("wheel.convertTo", { format: format.label })}
                onClick={() => onPick({ kind: "convert", name: format.label, value: format.id })}
              >
                {format.label}
              </Button>
            ))}
          </div>
        </SheetGroup>
      ))}
      <p className="picker-hint">{t("settings.picker.formats.hint")}</p>
    </div>
  );
}

/** Les actions de la roue Actions, rangées par part : la part entière, puis chacune des
 * siennes. */
function ActionChoices({
  windowLayout,
  onPick,
}: {
  windowLayout: boolean;
  onPick: (part: CustomPart) => void;
}) {
  const lang = useLanguage();
  // Les libellés des actions suivent la langue
  const choices = useMemo(() => actionChoices({ windowLayout }), [windowLayout, lang]);
  return (
    <div className="picker">
      {choices.map(({ group, actions }) => (
        <SheetGroup key={group.id} title={group.label}>
          {actions.map((action) => (
            <SheetItem
              key={action.id}
              icon={<PartIcon item={action} />}
              label={action.label}
              hint={
                action.children
                  ? t("settings.parts.withOptions", { action: action.action ?? "" })
                  : action.action
              }
              onClick={() => onPick({ kind: "action", name: action.label, value: action.id })}
            />
          ))}
        </SheetGroup>
      ))}
    </div>
  );
}

/** Raccourci ou commande : un nom pour la part, et ce qu'elle lance. */
function NamedForm({
  kind,
  current,
  valueLabel,
  placeholder,
  hint,
  onPick,
}: {
  kind: "shortcut" | "command";
  current: CustomPart | null;
  valueLabel: string;
  placeholder: string;
  hint: string;
  onPick: (part: CustomPart) => void;
}) {
  const [name, setName] = useState(current?.name ?? "");
  const [value, setValue] = useState(current?.value ?? "");
  const ready = name.trim() !== "" && value.trim() !== "";
  const form = useId();
  return (
    <form
      id={form}
      className="picker"
      onSubmit={(event) => {
        event.preventDefault();
        if (ready) onPick({ kind, name: name.trim(), value: value.trim() });
      }}
    >
      <label className="picker-field">
        <span>{t("settings.picker.partName")}</span>
        <input
          className="field"
          placeholder={t("settings.picker.namePlaceholder")}
          autoFocus
          maxLength={40}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label className="picker-field">
        <span>{valueLabel}</span>
        <input
          className="field"
          placeholder={placeholder}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </label>
      <p className="picker-hint">{hint}</p>
      <SheetAction>
        <Button submit form={form} variant="primary" disabled={!ready}>
          {t(current ? "settings.common.save" : "settings.common.add")}
        </Button>
      </SheetAction>
    </form>
  );
}
