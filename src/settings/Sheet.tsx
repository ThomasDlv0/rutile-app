import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { t } from "../i18n";
import { Button } from "../ui/Button";

const FOCUSABLE = "button:not(:disabled), input:not(:disabled), select:not(:disabled)";

/** Bas de la feuille ouverte, où son contenu pose son bouton principal. */
const Actions = createContext<HTMLElement | null>(null);

/** Feuille posée sur la fenêtre pour faire un choix. Échap, « Annuler » ou un clic à côté la
 * ferment, et le focus revient là d'où l'on venait. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const [actions, setActions] = useState<HTMLElement | null>(null);
  const opener = useRef(document.activeElement);

  useEffect(() => {
    const element = sheet.current;
    // Un champ prêt à être tapé garde le focus qu'il a pris
    if (element && !element.contains(document.activeElement)) element.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
      if (event.key !== "Tab" || !element) return;
      // La tabulation tourne dans la feuille, sans passer à la page dessous
      const stops = [...element.querySelectorAll<HTMLElement>(FOCUSABLE)];
      const edge = event.shiftKey ? stops[0] : stops[stops.length - 1];
      const inside = element.contains(document.activeElement);
      if (inside && document.activeElement !== edge && document.activeElement !== element) return;
      if (inside && document.activeElement === element && !event.shiftKey) return;
      event.preventDefault();
      (event.shiftKey ? stops[stops.length - 1] : stops[0])?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, []);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        ref={sheet}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
      >
        <h2 className="sheet-title">{title}</h2>
        <div className="sheet-body">
          <Actions.Provider value={actions}>{children}</Actions.Provider>
        </div>
        <div ref={setActions} className="sheet-actions">
          <Button onClick={onClose}>{t("settings.common.cancel")}</Button>
        </div>
      </div>
    </div>
  );
}

/** Bouton principal de la feuille, à côté d'« Annuler », où qu'on l'écrive dans son contenu. */
export function SheetAction({ children }: { children: ReactNode }) {
  const actions = useContext(Actions);
  return actions && createPortal(children, actions);
}

/** Choix rangés sous un même titre. */
export function SheetGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="sheet-group">
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/** Un choix de la feuille : son image, son nom, et ce qu'il fait. */
export function SheetItem({
  icon,
  label,
  hint,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <button type="button" className="sheet-item" onClick={onClick}>
      {icon}
      <span className="row-text">
        <span className="row-label">{label}</span>
        {hint && <span className="row-hint">{hint}</span>}
      </span>
    </button>
  );
}
