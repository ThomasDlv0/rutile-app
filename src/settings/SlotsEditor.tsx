import { t } from "../i18n";
import type { Settings } from "../ipc";
import { Button, IconButton } from "../ui/Button";
import type { WheelItem } from "../wheel/formats";
import { MAX_SECTORS, SECTOR_COUNT } from "../wheel/geometry";
import { PartIcon } from "./parts";
import { moved } from "./useSortable";
import { WheelEditor } from "./WheelEditor";
import { lookOf } from "./WheelPreview";

/** Boutons d'une part : la changer, la retirer. */
export function PartControls({
  name,
  onChange,
  onRemove,
}: {
  name: string;
  onChange: () => void;
  onRemove: () => void;
}) {
  return (
    <>
      <IconButton
        icon="pencil"
        label={t("settings.common.changeItem", { name })}
        onClick={onChange}
      />
      <IconButton
        icon="cross"
        label={t("settings.common.removeItem", { name })}
        onClick={onRemove}
      />
    </>
  );
}

/** Roue à emplacements, celle des apps ou du partage : six parts au moins, dont certaines
 * peuvent rester libres. */
export function SlotsEditor<Slot extends { name: string }>({
  mode,
  settings,
  items,
  slots,
  hint,
  note,
  error,
  onChange,
  onPick,
}: {
  mode: "apps" | "share";
  settings: Settings;
  /** Parts telles que la roue les affiche, une par emplacement. */
  items: readonly WheelItem[];
  slots: readonly (Slot | null)[];
  hint: (slot: Slot) => string | undefined;
  note?: string;
  error?: string;
  onChange: (slots: (Slot | null)[]) => void;
  /** Choisir ce que contient l'emplacement ; égal à leur nombre, il s'ajoute à la roue. */
  onPick: (index: number) => void;
}) {
  const count = slots.length;
  const free = slots.indexOf(null);
  // Au-delà de six parts, retirer une app retire sa part ; sinon la part reste, libre
  const remove = (index: number) =>
    onChange(
      count > SECTOR_COUNT
        ? slots.filter((_, i) => i !== index)
        : slots.map((slot, i) => (i === index ? null : slot)),
    );

  return (
    <WheelEditor
      mode={mode}
      items={items}
      look={lookOf(settings)}
      rows={slots.map((slot, index) => ({
        id: String(index),
        label: slot?.name ?? t("settings.common.free"),
        hint: slot ? hint(slot) : undefined,
        icon: <PartIcon item={items[index]} />,
        muted: !slot,
        part: index,
        control: slot ? (
          <PartControls
            name={slot.name}
            onChange={() => onPick(index)}
            onRemove={() => remove(index)}
          />
        ) : (
          <Button onClick={() => onPick(index)}>{t("settings.common.choose")}</Button>
        ),
      }))}
      note={note}
      error={error}
      // Une part de plus, une fois toutes les autres prises
      add={
        free < 0 && count < MAX_SECTORS
          ? { label: t("settings.common.addPart"), onClick: () => onPick(count) }
          : undefined
      }
      onMove={(from, to) => onChange(moved(slots, from, to))}
      onPart={onPick}
    />
  );
}
