import { language, t, tn } from "../i18n";
import type { FileKind, FirstWheel, Settings, SettingsTab } from "../ipc";
import { IconButton } from "../ui/Button";
import { Icon, type IconName } from "../ui/Icon";
import { FILE_KIND_LABELS } from "../wheel/actions";
import {
  type BuiltinMode,
  type Mode,
  customMode,
  isCustomMode,
  modeIcon,
} from "../wheel/formats";
import { modeName } from "../wheel/Wheel";
import {
  AddRow,
  type Change,
  DragHandle,
  type Errors,
  Row,
  Section,
  Select,
  Slider,
  Toggle,
} from "./controls";
import { FILE_KINDS, withMode } from "./shared";
import { moved, useSortable } from "./useSortable";

/** Page où se règle chaque roue de Rutile. */
const PAGE_OF: Record<BuiltinMode, SettingsTab> = {
  image: "conversion",
  video: "conversion",
  apps: "apps",
  share: "share",
  actions: "actions",
};

const KIND_ICONS: Record<FileKind, IconName> = {
  images: "image",
  videos: "video",
  pdfs: "document",
  archives: "zip",
  others: "folder",
};

/** Roues dans l'ordre du clic au centre : celui des réglages, puis celles qu'il ne cite pas
 * encore (une roue tout juste créée). */
function wheelKeys(settings: Settings): Mode[] {
  const known: Mode[] = [
    ...settings.modes.map((entry) => entry.id),
    ...settings.customWheels.map((wheel) => customMode(wheel.id)),
  ];
  const ordered = settings.wheelOrder.filter(
    (key, index, all) => known.includes(key) && all.indexOf(key) === index,
  );
  return [...ordered, ...known.filter((key) => !ordered.includes(key))];
}

/** Ligne de la liste des roues : une roue de Rutile ou une roue personnalisée. */
interface WheelRow {
  key: Mode;
  label: string;
  hint?: string;
  enabled: boolean;
  /** Affichée quels que soient les fichiers. */
  always: boolean;
  toggle: (next: boolean) => void;
  open: () => void;
}

export function WheelsTab({
  settings,
  errors,
  change,
  goTo,
  onCreate,
}: {
  settings: Settings;
  errors: Errors;
  change: Change;
  goTo: (tab: SettingsTab, wheel?: string) => void;
  /** Crée une roue et l'ouvre ; absent quand il n'y a plus de place. */
  onCreate?: () => void;
}) {
  const keys = wheelKeys(settings);
  const sortable = useSortable(keys.length, (from, to) =>
    change("wheels", { wheelOrder: moved(keys, from, to) }),
  );
  const rows = keys.flatMap((key): WheelRow[] => {
    if (!isCustomMode(key)) {
      const enabled = settings.modes.some((entry) => entry.id === key && entry.enabled);
      return [
        {
          key,
          label: modeName(key),
          enabled,
          always: enabled,
          toggle: (next) => change("wheels", { modes: withMode(settings, key, next) }),
          open: () => goTo(PAGE_OF[key]),
        },
      ];
    }
    const wheel = settings.customWheels.find((known) => customMode(known.id) === key);
    if (!wheel) return [];
    const count = wheel.parts.length;
    return [
      {
        key,
        label: wheel.name || t("settings.common.unnamed"),
        hint:
          count === 0 ? t("settings.wheels.customEmpty") : tn("settings.wheels.customParts", count),
        enabled: wheel.enabled,
        // Affichée quels que soient les fichiers : elle peut rester la seule roue
        always: wheel.enabled && count > 0 && wheel.extensions.length === 0,
        toggle: (enabled) =>
          change("wheels", {
            customWheels: settings.customWheels.map((known) =>
              known === wheel ? { ...known, enabled } : known,
            ),
          }),
        open: () => goTo("custom", wheel.id),
      },
    ];
  });
  const alwaysShown = rows.filter((row) => row.always).length;

  return (
    <>
      <Section error={errors.wheels} sorting={sortable.sorting}>
        {rows.map((row, index) => (
          <Row
            key={row.key}
            label={row.label}
            hint={row.hint}
            muted={!row.enabled}
            icon={
              <span className="part-icon">
                <Icon name={modeIcon(row.key)} size={18} />
              </span>
            }
            sortable={sortable.row(index)}
            handle={<DragHandle label={row.label} {...sortable.handle(index)} />}
          >
            <IconButton
              icon="pencil"
              label={t("settings.wheels.edit", { name: row.label })}
              onClick={row.open}
            />
            <Toggle
              checked={row.enabled}
              label={t("settings.common.showItem", { name: row.label })}
              // La dernière roue toujours affichée ne peut pas être masquée
              disabled={row.always && alwaysShown === 1}
              onChange={row.toggle}
            />
          </Row>
        ))}
        {onCreate && <AddRow label={t("settings.custom.new")} onClick={onCreate} />}
      </Section>

      <FileWheels settings={settings} error={errors.actions} change={change} />

      <Section title={t("settings.wheels.behavior")}>
        <Row label={t("settings.wheels.remember.label")} hint={t("settings.wheels.remember.hint")}>
          <Toggle
            checked={settings.rememberWheel}
            label={t("settings.wheels.remember.label")}
            onChange={(rememberWheel) => change("wheels", { rememberWheel })}
          />
        </Row>
        <Row label={t("settings.wheels.dwell.label")} hint={t("settings.wheels.dwell.hint")}>
          <Slider
            label={t("settings.wheels.dwell.label")}
            value={settings.dwellMs}
            min={400}
            max={2500}
            step={100}
            formatValue={(ms) =>
              t("settings.wheels.dwell.value", {
                seconds: (ms / 1000).toLocaleString(language(), { minimumFractionDigits: 1 }),
              })
            }
            onCommit={(dwellMs) => change("wheels", { dwellMs })}
          />
        </Row>
      </Section>
    </>
  );
}

/** Ce que propose le menu d'un type de fichier : seules les images et les vidéos se
 * convertissent. */
function firstChoices(kind: FileKind): { value: FirstWheel; label: string; mode: BuiltinMode | null }[] {
  const wheel = (value: FirstWheel, mode: BuiltinMode) => ({
    value,
    label: t("settings.wheels.first.wheel", { name: modeName(mode) }),
    mode,
  });
  return [
    { value: "usual", label: t("settings.wheels.first.usual"), mode: null },
    ...(kind === "images" ? [wheel("convert", "image")] : []),
    ...(kind === "videos" ? [wheel("convert", "video")] : []),
    wheel("actions", "actions"),
    wheel("share", "share"),
    wheel("apps", "apps"),
  ];
}

/** Roue qui s'ouvre d'abord quand arrive un fichier, selon son type. */
function FileWheels({
  settings,
  error,
  change,
}: {
  settings: Settings;
  error?: string;
  change: Change;
}) {
  return (
    <Section
      title={t("settings.wheels.files.title")}
      note={t("settings.wheels.files.note")}
      error={error}
    >
      {FILE_KINDS.map((kind) => {
        const fileWheel = settings.fileWheels[kind];
        const choices = firstChoices(kind);
        const chosen = choices.find(({ value }) => value === fileWheel.first) ?? choices[0];
        const hidden =
          chosen.mode !== null &&
          !settings.modes.some((entry) => entry.id === chosen.mode && entry.enabled);
        return (
          <Row
            key={kind}
            label={FILE_KIND_LABELS[kind]}
            hint={hidden ? t("settings.wheels.files.hidden") : undefined}
            icon={
              <span className="part-icon">
                <Icon name={KIND_ICONS[kind]} size={18} />
              </span>
            }
          >
            <Select
              label={t("settings.wheels.files.aria", { kind: FILE_KIND_LABELS[kind] })}
              value={chosen.value}
              options={choices}
              onChange={(first) =>
                change("actions", {
                  fileWheels: { ...settings.fileWheels, [kind]: { ...fileWheel, first } },
                })
              }
            />
          </Row>
        );
      })}
    </Section>
  );
}
