import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { t, useLanguage } from "../i18n";
import {
  SETTINGS_REFRESH_EVENT,
  SETTINGS_TAB_EVENT,
  getSettings,
  updateSettings,
  type CustomWheel,
  type Settings,
  type SettingsTab,
  type SettingsView,
} from "../ipc";
import { Icon } from "../ui/Icon";
import { MAX_SECTORS } from "../wheel/geometry";
import { ActionsTab } from "./ActionsTab";
import { AppsTab } from "./AppsTab";
import { ColorsTab } from "./ColorsTab";
import type { Errors, SectionId } from "./controls";
import { ConversionTab } from "./ConversionTab";
import { CustomIntro, CustomTab } from "./CustomTab";
import { isDefaultName, newWheel } from "./customWheels";
import { GeneralTab } from "./GeneralTab";
import { PREVIEW } from "./preview";
import { ShareTab } from "./ShareTab";
import { expectedView } from "./shared";
import { PAGES, Sidebar } from "./Sidebar";
import { WheelsTab } from "./WheelsTab";
import "./settings.css";

/** Page affichée, et pour « Mes roues » celle qu'on règle. */
interface Place {
  tab: SettingsTab;
  wheel: string | null;
}

export function SettingsApp() {
  // Un nouveau rendu à chaque changement de langue, pour toute la fenêtre
  useLanguage();
  const [view, setView] = useState<SettingsView | null>(isTauri() ? null : PREVIEW);
  const [place, setPlace] = useState<Place>({ tab: "general", wheel: null });
  const [errors, setErrors] = useState<Errors>({});
  // Dernière vue, pour ce qui s'enregistre un instant après (curseurs, couleurs)
  const latest = useRef(view);
  latest.current = view;

  const page = useRef<HTMLDivElement>(null);
  const focusInPage = useRef(false);
  const goTo = useCallback((tab: SettingsTab, wheel?: string) => {
    focusInPage.current = page.current?.contains(document.activeElement) ?? false;
    setPlace({ tab, wheel: wheel ?? null });
  }, []);

  useEffect(() => {
    if (!isTauri()) return;
    void getSettings().then((loaded) => {
      setView(loaded);
      if (loaded.tab) goTo(loaded.tab);
    });
    // Une part vide de la roue ramène la fenêtre déjà ouverte sur la bonne page
    const onTab = listen<SettingsTab>(SETTINGS_TAB_EVENT, ({ payload }) => goTo(payload));
    // Le logo d'un site arrive après coup : les icônes sont relues
    const onRefresh = listen(SETTINGS_REFRESH_EVENT, () => void getSettings().then(setView));
    return () => {
      void onTab.then((stop) => stop());
      void onRefresh.then((stop) => stop());
    };
  }, [goTo]);

  // Chaque page s'ouvre par le haut. Si le bouton qui y menait a disparu avec la précédente, le
  // clavier repart de la barre latérale
  useLayoutEffect(() => {
    if (page.current) page.current.scrollTop = 0;
    if (focusInPage.current && document.activeElement === document.body) {
      document.querySelector<HTMLElement>('.nav-item[aria-current="page"]')?.focus();
    }
    focusInPage.current = false;
  }, [place]);

  // Réponses de Rust : seule la dernière demandée compte
  const request = useRef(0);
  const change = useCallback(async (section: SectionId, patch: Partial<Settings>) => {
    const before = latest.current;
    if (!before) return;
    const settings = { ...before.settings, ...patch };
    // La fenêtre montre le changement tout de suite, Rust le confirme
    latest.current = expectedView(before, settings);
    setView(latest.current);
    setErrors((current) => ({ ...current, [section]: undefined }));
    if (!isTauri()) return;
    const number = ++request.current;
    let answer: SettingsView;
    try {
      answer = await updateSettings(settings);
    } catch (error) {
      setErrors((current) => ({ ...current, [section]: String(error) }));
      // Rust a gardé l'ancienne valeur : on réaffiche ce qui est réellement appliqué
      answer = await getSettings();
    }
    if (number === request.current) setView(answer);
  }, []);

  if (!view) return <div className="settings" />;
  const { settings } = view;
  const { customWheels } = settings;
  const { tab } = place;
  const { label, intro } = PAGES[tab];
  const index =
    tab === "custom"
      ? Math.max(
          customWheels.findIndex(({ id }) => id === place.wheel),
          0,
        )
      : -1;
  const wheel: CustomWheel | undefined = customWheels[index];

  const create =
    customWheels.length < MAX_SECTORS
      ? () => {
          const created = newWheel(customWheels);
          void change("custom", { customWheels: [...customWheels, created] });
          goTo("custom", created.id);
        }
      : undefined;

  return (
    <div className="settings" data-platform={view.platform}>
      <Sidebar
        tab={tab}
        wheel={wheel?.id ?? null}
        wheels={customWheels}
        goTo={goTo}
        onCreate={create}
      />
      <main className="page">
        <header className="page-head" data-tauri-drag-region>
          <h1>
            {wheel ? (
              <WheelName
                key={wheel.id}
                wheel={wheel}
                onRename={(name) =>
                  void change("custom", {
                    customWheels: customWheels.map((known) =>
                      known === wheel ? { ...known, name } : known,
                    ),
                  })
                }
              />
            ) : (
              t(label)
            )}
          </h1>
        </header>
        <div ref={page} className="page-body">
          <div key={`${tab} ${wheel?.id ?? ""}`} className="page-content">
            {intro && <p className="page-intro">{t(intro)}</p>}
            {tab === "general" && (
              <GeneralTab
                view={view}
                errors={errors}
                setErrors={setErrors}
                setView={setView}
                change={change}
              />
            )}
            {tab === "colors" && <ColorsTab view={view} error={errors.colors} change={change} />}
            {tab === "wheels" && (
              <WheelsTab
                settings={settings}
                errors={errors}
                change={change}
                goTo={goTo}
                onCreate={create}
              />
            )}
            {tab === "conversion" && (
              <ConversionTab settings={settings} error={errors.quality} change={change} />
            )}
            {tab === "actions" && <ActionsTab view={view} errors={errors} change={change} />}
            {tab === "apps" && <AppsTab view={view} errors={errors} change={change} />}
            {tab === "share" && <ShareTab view={view} errors={errors} change={change} />}
            {wheel && (
              <CustomTab
                view={view}
                index={index}
                error={errors.custom}
                change={change}
                onRemoved={() => goTo("wheels")}
              />
            )}
            {tab === "custom" && !wheel && (
              <CustomIntro error={errors.custom} onCreate={create} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

/** Le nom d'une roue de l'utilisateur, en titre de sa page : on clique dessus pour le changer. */
function WheelName({ wheel, onRename }: { wheel: CustomWheel; onRename: (name: string) => void }) {
  const [name, setName] = useState(wheel.name);
  // Une roue toute neuve attend son nom : le champ est prêt à être tapé
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (wheel.parts.length === 0 && isDefaultName(wheel.name)) field.current?.select();
    // Seulement à l'ouverture de la roue
  }, []);
  const placeholder = t("settings.common.unnamed");
  return (
    <label className="wheel-name">
      {/* Le champ prend la largeur du nom, pour que le crayon le suive */}
      <span data-text={name || placeholder}>
        <input
          ref={field}
          size={1}
          aria-label={t("settings.custom.name")}
          placeholder={placeholder}
          maxLength={30}
          spellCheck={false}
          value={name}
          onChange={(event) => setName(event.target.value)}
          onBlur={() => {
            const typed = name.trim();
            setName(typed || wheel.name);
            if (typed && typed !== wheel.name) onRename(typed);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </span>
      <Icon name="pencil" size={16} weight={2} />
    </label>
  );
}
