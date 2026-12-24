import { useState, type ReactNode } from "react";
import type { Mode, WheelItem } from "../wheel/formats";
import { Icon } from "../ui/Icon";
import { AddRow, DragHandle, Row, SectionError } from "./controls";
import { useSortable } from "./useSortable";
import { type WheelLook, WheelPreview } from "./WheelPreview";

/** Une ligne de la liste, à côté de la roue. */
export interface EditorRow {
  id: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  muted?: boolean;
  /** Part de l'aperçu qu'elle allume au survol ; `null` si elle n'y est pas. */
  part: number | null;
  control: ReactNode;
}

/** Une roue et ses parts côte à côte : la même page pour les actions, les apps, le partage et
 * les roues de l'utilisateur. Survoler une ligne allume sa part ; glisser une ligne la déplace. */
export function WheelEditor({
  mode,
  title,
  items,
  look,
  rows,
  note,
  error,
  invite,
  add,
  onMove,
  onPart,
}: {
  mode: Mode;
  title?: string;
  items: readonly WheelItem[];
  look: WheelLook;
  rows: readonly EditorRow[];
  note?: string;
  error?: string;
  /** Ce qu'on lit à côté d'une roue encore vide. */
  invite?: { title: string; text: string };
  /** Ajoute une part ; absent quand la roue est pleine. */
  add?: { label: string; onClick: () => void };
  onMove: (from: number, to: number) => void;
  onPart: (index: number) => void;
}) {
  const sortable = useSortable(rows.length, onMove);
  const [lit, setLit] = useState<string | null>(null);
  const part = rows.find((row) => row.id === lit)?.part ?? null;
  return (
    <section className="editor">
      <div className="stage">
        {items.length > 0 ? (
          <WheelPreview
            // Une autre roue s'affiche d'emblée, sans tourner depuis la précédente
            key={mode}
            mode={mode}
            title={title}
            items={items}
            look={look}
            lit={part}
            onPart={onPart}
          />
        ) : (
          <button type="button" className="stage-empty" onClick={add?.onClick}>
            <Icon name="plus" size={28} />
            {add?.label}
          </button>
        )}
      </div>
      {rows.length === 0 && invite ? (
        <div className="editor-invite">
          <h2>{invite.title}</h2>
          <p>{invite.text}</p>
          <SectionError message={error} />
        </div>
      ) : (
        <div className="editor-parts">
          <div className="card" data-sorting={sortable.sorting || undefined}>
            {rows.map((row, index) => (
              <Row
                key={row.id}
                label={row.label}
                hint={row.hint}
                icon={row.icon}
                muted={row.muted}
                sortable={sortable.row(index)}
                handle={<DragHandle label={row.label} {...sortable.handle(index)} />}
                onLit={(on) => setLit(on ? row.id : null)}
              >
                {row.control}
              </Row>
            ))}
            {add && <AddRow {...add} />}
          </div>
          {note && <p className="section-note">{note}</p>}
          <SectionError message={error} />
        </div>
      )}
    </section>
  );
}
