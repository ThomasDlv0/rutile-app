import { useState } from "react";
import { t } from "../i18n";
import type { FileKind, PartEntry, SettingsView } from "../ipc";
import {
  type ActionNode,
  type Arranged,
  FILE_ACTIONS,
  FILE_KIND_LABELS,
  actionCatalog,
  arrange,
  colorizeActions,
  partEntries,
} from "../wheel/actions";
import { type Change, type Errors, Row, Section, Segmented, Toggle } from "./controls";
import { PartIcon } from "./parts";
import { BuiltinHiddenNotice, FILE_KINDS, canPlaceWindows } from "./shared";
import { moved } from "./useSortable";
import { WheelEditor } from "./WheelEditor";
import { lookOf } from "./WheelPreview";

/** La roue Actions change avec ce qu'on lui apporte : rien, ou un type de fichier. */
type Situation = "none" | FileKind;

const toggleId = (id: string) => `afficher-${id}`;

export function ActionsTab({
  view,
  errors,
  change,
}: {
  view: SettingsView;
  errors: Errors;
  change: Change;
}) {
  const { settings } = view;
  const [situation, setSituation] = useState<Situation>("none");

  const parts: Arranged<ActionNode>[] =
    situation === "none"
      ? arrange(actionCatalog({ windowLayout: canPlaceWindows(view) }), settings.actionParts)
      : arrange(FILE_ACTIONS[situation], settings.fileWheels[situation].parts);
  const save = (next: readonly Arranged<ActionNode>[]) => {
    const entries: PartEntry[] = partEntries(next);
    if (situation === "none") {
      change("actions", { actionParts: entries });
      return;
    }
    const { fileWheels } = settings;
    change("actions", {
      fileWheels: { ...fileWheels, [situation]: { ...fileWheels[situation], parts: entries } },
    });
  };

  const shown = parts.filter(({ enabled }) => enabled).map(({ item }) => item);
  const items = colorizeActions(shown, settings.formatColors);
  const colored = colorizeActions(
    parts.map(({ item }) => item),
    settings.formatColors,
  );
  const rows = parts.map(({ item, enabled }, index) => ({
    id: item.id,
    label: item.label,
    hint: item.action,
    icon: <PartIcon item={colored[index]} />,
    muted: !enabled,
    part: enabled ? shown.indexOf(item) : null,
    control: (
      <Toggle
        id={toggleId(item.id)}
        checked={enabled}
        label={t("settings.common.showItem", { name: item.label })}
        // La roue garde au moins une part
        disabled={enabled && shown.length === 1}
        onChange={(next) =>
          save(parts.map((part, i) => (i === index ? { ...part, enabled: next } : part)))
        }
      />
    ),
  }));

  return (
    <>
      <BuiltinHiddenNotice settings={settings} mode="actions" change={change} />
      <Segmented
        label={t("settings.actions.situation")}
        value={situation}
        options={[
          { value: "none", label: t("settings.actions.noFile") },
          ...FILE_KINDS.map((kind) => ({ value: kind, label: FILE_KIND_LABELS[kind] })),
        ]}
        onChange={setSituation}
      />
      <WheelEditor
        // Une autre situation, une autre roue : rien ne glisse de l'une à l'autre
        key={situation}
        mode="actions"
        items={items}
        look={lookOf(settings)}
        rows={rows}
        note={t(situation === "none" ? "settings.actions.note" : "settings.actions.fileNote")}
        error={errors.actions ?? errors.wheels}
        onMove={(from, to) => save(moved(parts, from, to))}
        // Cliquer une part mène à sa ligne
        onPart={(index) => document.getElementById(toggleId(items[index].id))?.focus()}
      />
      <Section title={t("settings.actions.capture.title")}>
        <Row
          label={t("settings.actions.capture.reopen")}
          hint={t("settings.actions.capture.reopenHint")}
        >
          <Toggle
            checked={settings.captureReopen}
            label={t("settings.actions.capture.reopen")}
            onChange={(captureReopen) => change("actions", { captureReopen })}
          />
        </Row>
      </Section>
    </>
  );
}
