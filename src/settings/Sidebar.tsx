import type { ReactNode } from "react";
import { GemIcon } from "../GemIcon";
import { type MessageKey, t } from "../i18n";
import type { CustomWheel, SettingsTab } from "../ipc";
import { Icon, type IconName } from "../ui/Icon";

/** Les pages : leur nom, leur pictogramme, et une phrase d'introduction pour celles qui en ont
 * besoin. */
export const PAGES: Record<SettingsTab, { label: MessageKey; icon: IconName; intro?: MessageKey }> = {
  general: { label: "settings.tabs.general", icon: "sliders" },
  colors: { label: "settings.tabs.colors", icon: "palette", intro: "settings.colors.intro" },
  wheels: { label: "settings.tabs.wheels", icon: "list", intro: "settings.wheels.intro" },
  conversion: { label: "settings.tabs.conversion", icon: "convert" },
  actions: { label: "settings.tabs.actions", icon: "bolt" },
  apps: { label: "settings.tabs.apps", icon: "apps", intro: "settings.apps.intro" },
  share: { label: "settings.tabs.share", icon: "share", intro: "settings.share.intro" },
  custom: { label: "settings.tabs.custom", icon: "wheel" },
};

const RUTILE: readonly SettingsTab[] = ["general", "colors"];
const WHEELS: readonly SettingsTab[] = ["wheels", "conversion", "actions", "apps", "share"];

/** Barre latérale : Rutile, ses roues, puis celles de l'utilisateur. */
export function Sidebar({
  tab,
  wheel,
  wheels,
  goTo,
  onCreate,
}: {
  tab: SettingsTab;
  /** Roue de l'utilisateur affichée, par son identifiant. */
  wheel: string | null;
  wheels: readonly CustomWheel[];
  goTo: (tab: SettingsTab, wheel?: string) => void;
  /** Crée une roue ; absent quand il n'y a plus de place. */
  onCreate?: () => void;
}) {
  const page = (id: SettingsTab) => (
    <NavItem key={id} icon={PAGES[id].icon} current={tab === id} onClick={() => goTo(id)}>
      {t(PAGES[id].label)}
    </NavItem>
  );
  return (
    <nav className="sidebar" aria-label={t("settings.tabs.aria")}>
      <div className="window-bar" data-tauri-drag-region />
      <div className="sidebar-pages">
        <NavGroup>{RUTILE.map(page)}</NavGroup>
        <NavGroup title={t("settings.tabs.group")}>{WHEELS.map(page)}</NavGroup>
        <NavGroup title={t("settings.tabs.custom")}>
          {wheels.map(({ id, name, enabled }) => (
            <NavItem
              key={id}
              icon="wheel"
              current={tab === "custom" && wheel === id}
              muted={!enabled}
              onClick={() => goTo("custom", id)}
            >
              {name || t("settings.common.unnamed")}
            </NavItem>
          ))}
          {onCreate && (
            <NavItem icon="plus" muted onClick={onCreate}>
              {t("settings.custom.new")}
            </NavItem>
          )}
        </NavGroup>
      </div>
      <p className="sidebar-brand">
        <GemIcon size={20} />
        Rutile
      </p>
    </nav>
  );
}

function NavGroup({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <div className="nav-group" role="group" aria-label={title}>
      {title && <p>{title}</p>}
      {children}
    </div>
  );
}

function NavItem({
  icon,
  current,
  muted,
  onClick,
  children,
}: {
  icon: IconName;
  current?: boolean;
  /** Roue masquée, ou simple commande : en retrait. */
  muted?: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      className="nav-item"
      aria-current={current ? "page" : undefined}
      data-muted={muted || undefined}
      title={children}
      onClick={onClick}
    >
      <Icon name={icon} size={18} />
      <span>{children}</span>
    </button>
  );
}
