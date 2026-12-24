import { useEffect, useRef, useState } from "react";
import { type MessageKey, t } from "../i18n";
import type { CustomWheel, CustomWheelView, SettingsView, WheelBorder } from "../ipc";
import { Button } from "../ui/Button";
import { actionTree, colorizeActions, customTree } from "../wheel/actions";
import { DEFAULT_ACCENT } from "../wheel/color";
import {
  type Mode,
  OUTPUT_FORMATS,
  VIDEO_FORMATS,
  type WheelItem,
  colorize,
  customMode,
} from "../wheel/formats";
import { modeName } from "../wheel/Wheel";
import {
  type Change,
  Row,
  SLIDER_COMMIT_MS,
  Section,
  SectionError,
  Segmented,
  Select,
  Toggle,
} from "./controls";
import { COLORFUL, paletteOf } from "./palette";
import { canPlaceWindows } from "./shared";
import { Swatches } from "./Swatches";
import { WheelPreview } from "./WheelPreview";

/** Roue dont on règle les couleurs : une roue de Rutile, ou une roue perso (`custom`, son
 * rang dans les réglages). */
type ColorWheel = { key: Mode; title: string; custom: number | null };

interface ColorDraft {
  colors: Record<string, string>;
  highlight: string | null;
  border: WheelBorder;
  borderColor: string | null;
  /** Couleur propre de chaque part des roues perso : par roue, dans l'ordre de ses parts. */
  parts: Record<string, (string | null)[]>;
}

const NO_COLORS: Pick<ColorDraft, "colors" | "highlight" | "border" | "borderColor"> = {
  colors: {},
  highlight: null,
  border: "none",
  borderColor: null,
};

/** Couleurs propres des parts des roues perso, telles qu'enregistrées. */
function partColors(wheels: readonly CustomWheel[]): ColorDraft["parts"] {
  return Object.fromEntries(
    wheels.map((wheel) => [wheel.id, wheel.parts.map((part) => part.color ?? null)]),
  );
}

/** Les roues perso telles qu'on les affiche, avec les couleurs propres de `parts`. */
function withPartColors(
  custom: readonly CustomWheelView[],
  parts: ColorDraft["parts"],
): CustomWheelView[] {
  return custom.map((wheel) => ({
    ...wheel,
    parts: wheel.parts.map((part, slot) => ({ ...part, color: parts[wheel.id]?.[slot] ?? null })),
  }));
}

/** Rang d'une part de roue perso, d'après l'identifiant de sa part sur la roue. */
const slotOf = (id: string) => Number(id.split("-")[2]);

const BORDERS: { value: WheelBorder; label: MessageKey }[] = [
  { value: "none", label: "settings.colors.border.none" },
  { value: "light", label: "settings.colors.border.light" },
  { value: "dark", label: "settings.colors.border.dark" },
  { value: "color", label: "settings.colors.border.color" },
];

export function ColorsTab({
  view,
  error,
  change,
}: {
  view: SettingsView;
  error?: string;
  change: Change;
}) {
  const { settings } = view;
  const { customWheels } = settings;
  const [draft, update] = useColorDraft(view, change);

  /** Parts d'une roue de l'utilisateur, avec les couleurs propres de `parts`. */
  const customParts = (index: number, parts: ColorDraft["parts"]) =>
    customTree(
      { windowLayout: canPlaceWindows(view), custom: withPartColors(view.custom, parts) },
      index,
    );

  // Roues de Rutile qui ont des couleurs, puis celles de l'utilisateur ; une roue qui n'a pas
  // de part à montrer n'a rien à régler
  const wheels: ColorWheel[] = [
    { key: "image", title: modeName("image"), custom: null },
    { key: "video", title: modeName("video"), custom: null },
    { key: "actions", title: modeName("actions"), custom: null },
    ...customWheels.flatMap((wheel, index) =>
      customParts(index, {}).length === 0
        ? []
        : [
            {
              key: customMode(wheel.id),
              title: wheel.name || t("settings.common.unnamed"),
              custom: index,
            },
          ],
    ),
  ];
  const [shown, setShown] = useState<Mode>("image");
  const wheel = wheels.find(({ key }) => key === shown) ?? wheels[0];

  // Parts de la roue affichée telles qu'à l'origine, puis à leurs couleurs. L'origine d'une part
  // perso est la couleur de son format ou de son action, s'il en a une
  const [original, items]: [readonly WheelItem[], readonly WheelItem[]] = (() => {
    const { custom } = wheel;
    if (custom !== null) {
      const colored = (parts: ColorDraft["parts"]) =>
        colorizeActions(customParts(custom, parts), draft.colors);
      return [colored({}), colored(draft.parts)];
    }
    const parts =
      wheel.key === "actions"
        ? actionTree({ windowLayout: canPlaceWindows(view), actionParts: settings.actionParts })
        : wheel.key === "video"
          ? VIDEO_FORMATS
          : OUTPUT_FORMATS;
    return [parts, colorize(parts, draft.colors)];
  })();

  // Part dont on règle la couleur ; la première l'est d'emblée
  const [target, setTarget] = useState("");
  const selected = Math.max(
    items.findIndex(({ id }) => id === target),
    0,
  );
  const part = items[selected];
  const inherited = original[selected]?.color ?? null;
  // Une app, un dossier ou un site montre son icône : sa couleur ne se verrait pas
  const colorable = !part?.icon;

  const setColor = (color: string | null) => {
    if (wheel.custom !== null) {
      const { id } = customWheels[wheel.custom];
      const colors = [...(draft.parts[id] ?? [])];
      colors[slotOf(part.id)] = color;
      update({ ...draft, parts: { ...draft.parts, [id]: colors } });
      return;
    }
    const { [part.id]: _, ...colors } = draft.colors;
    update({ ...draft, colors: color ? { ...colors, [part.id]: color } : colors });
  };
  const chosen =
    wheel.custom === null
      ? (draft.colors[part.id] ?? null)
      : (draft.parts[customWheels[wheel.custom].id]?.[slotOf(part.id)] ?? null);

  const copper = { name: t("settings.colors.palette.copper"), color: DEFAULT_ACCENT };
  const customized =
    Object.keys(draft.colors).length > 0 ||
    draft.highlight !== null ||
    draft.border !== "none" ||
    Object.values(draft.parts).some((colors) => colors.some((color) => color !== null));

  return (
    <>
      <section className="editor">
        <div className="stage">
          <WheelPreview
            // Une autre roue s'affiche d'emblée, sans tourner depuis la précédente
            key={wheel.key}
            mode={wheel.key}
            title={wheel.custom === null ? undefined : wheel.title}
            items={items}
            look={{
              accent: draft.highlight,
              border: draft.border,
              borderColor: draft.borderColor ?? draft.highlight,
              glass: settings.wheelGlass,
            }}
            lit={selected}
            namesOnly
            onPart={(index) => setTarget(items[index].id)}
          />
        </div>
        <div className="editor-parts">
          <div className="card">
            <Row label={t("settings.colors.palette.label")}>
              <Segmented
                label={t("settings.colors.palette.label")}
                value={paletteOf(draft.colors)}
                options={[
                  { value: "neutral", label: t("settings.colors.palette.neutral") },
                  { value: "colorful", label: t("settings.colors.palette.colorful") },
                ]}
                onChange={(choice) =>
                  update({ ...draft, colors: choice === "neutral" ? {} : { ...COLORFUL } })
                }
              />
            </Row>
            <Row label={t("settings.colors.wheel.label")}>
              <Select
                label={t("settings.colors.wheel.label")}
                value={wheel.key}
                options={wheels.map(({ key, title }) => ({ value: key, label: title }))}
                onChange={(key) => {
                  setShown(key);
                  setTarget("");
                }}
              />
            </Row>
            <Row label={t("settings.colors.part.label")}>
              <Select
                label={t("settings.colors.part.label")}
                value={part.id}
                options={items.map(({ id, label }) => ({ value: id, label }))}
                onChange={setTarget}
              />
            </Row>
            {colorable ? (
              <Row
                stacked
                label={t("settings.colors.part.color")}
                hint={t(
                  wheel.custom !== null
                    ? "settings.colors.hint.custom"
                    : wheel.key === "actions"
                      ? "settings.colors.hint.actions"
                      : "settings.colors.hint.format",
                )}
              >
                <Swatches
                  label={t("settings.colors.partTitle", { part: part.label })}
                  value={chosen}
                  original={{
                    name: t(
                      inherited ? "settings.colors.swatch.original" : "settings.colors.palette.neutral",
                    ),
                    color: inherited,
                  }}
                  onPick={setColor}
                />
              </Row>
            ) : (
              <Row label={t("settings.colors.part.color")} hint={t("settings.colors.hint.icon")} />
            )}
          </div>
          <SectionError message={error} />
        </div>
      </section>

      <Section title={t("settings.colors.disc.title")}>
        <Row
          label="Liquid Glass"
          hint={t(view.nativeGlass ? "settings.colors.glass.hintNative" : "settings.colors.glass.hintFake")}
        >
          <Toggle
            checked={settings.wheelGlass}
            label="Liquid Glass"
            onChange={(wheelGlass) => change("colors", { wheelGlass })}
          />
        </Row>
        <Row label={t("settings.colors.highlight.label")}>
          <Swatches
            label={t("settings.colors.highlight.label")}
            value={draft.highlight}
            original={copper}
            onPick={(highlight) => update({ ...draft, highlight })}
          />
        </Row>
        <Row label={t("settings.colors.border.label")}>
          <Segmented
            label={t("settings.colors.border.label")}
            value={draft.border}
            options={BORDERS.map(({ value, label }) => ({ value, label: t(label) }))}
            onChange={(border) => update({ ...draft, border })}
          />
        </Row>
        {draft.border === "color" && (
          <Row label={t("settings.colors.border.colorAria")}>
            <Swatches
              label={t("settings.colors.border.colorAria")}
              value={draft.borderColor}
              // Sans choix, le contour suit la part survolée
              original={{
                name: t("settings.colors.highlight.label"),
                color: draft.highlight ?? DEFAULT_ACCENT,
              }}
              onPick={(borderColor) => update({ ...draft, borderColor })}
            />
          </Row>
        )}
        <Row label={t("settings.colors.original.label")}>
          <Button
            disabled={!customized}
            onClick={() => update({ ...NO_COLORS, parts: {} })}
          >
            {t("settings.colors.original.reset")}
          </Button>
        </Row>
      </Section>
    </>
  );
}

/** Couleurs en cours de réglage : l'aperçu les suit tout de suite, elles s'enregistrent un instant
 * après, pour ne pas écrire à chaque mouvement dans le sélecteur du système. */
function useColorDraft(view: SettingsView, change: Change) {
  const { formatColors, highlightColor, wheelBorder, wheelBorderColor, customWheels } =
    view.settings;
  const saved = (): ColorDraft => ({
    colors: formatColors,
    highlight: highlightColor,
    border: wheelBorder,
    borderColor: wheelBorderColor,
    parts: partColors(customWheels),
  });
  const [draft, setDraft] = useState<ColorDraft>(saved);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    // Un choix encore en route n'est pas remplacé par ce que Rust vient de confirmer
    if (timer.current === undefined) setDraft(saved());
  }, [formatColors, highlightColor, wheelBorder, wheelBorderColor, customWheels]);

  const update = (next: ColorDraft) => {
    setDraft(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = undefined;
      change("colors", {
        formatColors: next.colors,
        highlightColor: next.highlight,
        wheelBorder: next.border,
        wheelBorderColor: next.borderColor,
        customWheels: customWheels.map((wheel) => ({
          ...wheel,
          parts: wheel.parts.map((part, slot) => ({
            ...part,
            color: next.parts[wheel.id]?.[slot] ?? null,
          })),
        })),
      });
    }, SLIDER_COMMIT_MS);
  };
  return [draft, update] as const;
}
