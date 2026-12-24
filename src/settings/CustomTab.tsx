import { useEffect, useState } from "react";
import { t } from "../i18n";
import type { CustomPart, CustomWheel, PartKind, SettingsView } from "../ipc";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { colorizeActions, customTree } from "../wheel/actions";
import { customMode } from "../wheel/formats";
import { MAX_SECTORS } from "../wheel/geometry";
import { type Change, Row, Section, SectionError } from "./controls";
import { PartPicker } from "./PartPicker";
import { PartIcon, partHint } from "./parts";
import { HiddenNotice, canPlaceWindows } from "./shared";
import { PartControls } from "./SlotsEditor";
import { moved } from "./useSortable";
import { parseExtensions } from "./web";
import { WheelEditor } from "./WheelEditor";
import { lookOf } from "./WheelPreview";

/** Temps laissé pour confirmer la suppression d'une roue. */
const CONFIRM_MS = 4000;

/** Invitation à composer une première roue. */
export function CustomIntro({ error, onCreate }: { error?: string; onCreate?: () => void }) {
  return (
    <div className="empty">
      <Icon name="wheel" size={48} weight={1.25} />
      <h2>{t("settings.custom.intro.title")}</h2>
      <p>{t("settings.custom.intro.text")}</p>
      <Button variant="primary" large onClick={onCreate}>
        {t("settings.custom.intro.create")}
      </Button>
      <SectionError message={error} />
    </div>
  );
}

/** Une roue de l'utilisateur : ses parts, et les fichiers qu'elle concerne. */
export function CustomTab({
  view,
  index,
  error,
  change,
  onRemoved,
}: {
  view: SettingsView;
  /** Rang de la roue parmi celles de l'utilisateur. */
  index: number;
  error?: string;
  change: Change;
  onRemoved: () => void;
}) {
  const { settings } = view;
  const wheel = settings.customWheels[index];
  const { parts } = wheel;
  // Part dont on choisit le contenu ; égale au nombre de parts, elle s'ajoute
  const [picking, setPicking] = useState<number | null>(null);

  const save = (patch: Partial<CustomWheel>) =>
    change("custom", {
      customWheels: settings.customWheels.map((known, i) =>
        i === index ? { ...known, ...patch } : known,
      ),
    });
  const setPart = (slot: number, part: CustomPart) => {
    const next = [...parts];
    next[slot] = part;
    save({ parts: next });
  };

  const windowLayout = canPlaceWindows(view);
  const nodes = colorizeActions(
    customTree({ windowLayout, custom: view.custom }, index),
    settings.formatColors,
  );
  // L'identifiant d'une part finit par son rang ; une part d'une autre version, que cette roue ne
  // sait pas afficher, n'a pas de nœud
  const slotOf = (id: string) => Number(id.split("-")[2]);
  const rows = parts.map((part, slot) => {
    const position = nodes.findIndex((node) => slotOf(node.id) === slot);
    const node = nodes[position];
    const label = node?.label ?? (part.name || t("settings.custom.unknownPart"));
    return {
      id: String(slot),
      label,
      hint: node ? partHint(part, node) : t("settings.custom.unavailable"),
      icon: <PartIcon item={node ?? { label: "?" }} />,
      muted: !node,
      part: node ? position : null,
      control: (
        <PartControls
          name={label}
          onChange={() => setPicking(slot)}
          onRemove={() => save({ parts: parts.filter((_, i) => i !== slot) })}
        />
      ),
    };
  });

  const kinds: PartKind[] = [
    "app",
    "folder",
    "url",
    "convert",
    "action",
    // Les Raccourcis n'existent que sur macOS
    ...(view.platform === "macos" ? (["shortcut"] as const) : []),
    "command",
  ];

  return (
    <>
      {!wheel.enabled && <HiddenNotice onShow={() => save({ enabled: true })} />}
      <WheelEditor
        mode={customMode(wheel.id)}
        title={wheel.name}
        items={nodes}
        look={lookOf(settings)}
        rows={rows}
        invite={{ title: t("settings.custom.intro.title"), text: t("settings.custom.intro.text") }}
        error={error}
        add={
          parts.length < MAX_SECTORS
            ? { label: t("settings.common.addPart"), onClick: () => setPicking(parts.length) }
            : undefined
        }
        onMove={(from, to) => save({ parts: moved(parts, from, to) })}
        onPart={(part) => setPicking(slotOf(nodes[part].id))}
      />

      <Section title={t("settings.custom.wheel.title")}>
        <Row
          label={t("settings.custom.extensions.label")}
          hint={t(
            wheel.extensions.length > 0
              ? "settings.custom.extensions.limited"
              : "settings.custom.extensions.always",
          )}
        >
          <input
            className="field"
            aria-label={t("settings.custom.extensions.aria")}
            placeholder="pdf, docx…"
            autoCapitalize="off"
            spellCheck={false}
            defaultValue={wheel.extensions.join(", ")}
            onBlur={(event) => {
              const extensions = parseExtensions(event.target.value);
              event.target.value = extensions.join(", ");
              if (extensions.join() !== wheel.extensions.join()) save({ extensions });
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") event.currentTarget.blur();
            }}
          />
        </Row>
        <Row label={t("settings.custom.remove")}>
          <ConfirmButton
            onConfirm={() => {
              change("custom", {
                customWheels: settings.customWheels.filter((_, i) => i !== index),
              });
              onRemoved();
            }}
          />
        </Row>
      </Section>

      {picking !== null && (
        <PartPicker
          title={
            rows[picking]
              ? t("settings.common.changeItem", { name: rows[picking].label })
              : t("settings.common.newPart")
          }
          kinds={kinds}
          current={parts[picking] ?? null}
          windowLayout={windowLayout}
          onPick={(part) => {
            setPart(picking, part);
            setPicking(null);
          }}
          onCancel={() => setPicking(null)}
        />
      )}
    </>
  );
}

/** Suppression en deux clics : le second confirme, dans les secondes qui suivent. */
function ConfirmButton({ onConfirm }: { onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const timer = window.setTimeout(() => setAsking(false), CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [asking]);
  return (
    <Button variant="danger" onClick={() => (asking ? onConfirm() : setAsking(true))}>
      {t(asking ? "settings.custom.confirmRemove" : "settings.custom.removeButton")}
    </Button>
  );
}
