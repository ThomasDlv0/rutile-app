import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { GemIcon } from "../GemIcon";
import { t, useLanguage } from "../i18n";
import { Button, IconButton } from "../ui/Button";
import { Icon } from "../ui/Icon";
import {
  UPDATE_PROMPT_EVENT,
  acceptUpdate,
  dismissUpdate,
  fitUpdateWindow,
  openReleases,
  updateView,
  type UpdatePrompt,
  type UpdateView,
} from "./ipc";
import { type Inline, parseNotes } from "./notes";
import "./update.css";

// Aperçu dans un navigateur : `?view=update&state=available|downloading|installing|uptodate|error`
// et `&platform=windows|linux` pour la barre dessinée par la page
const PREVIEW_NOTES = `**Rutile 1.5.0** soigne son allure : un nouveau logo, des réglages animés et cette fenêtre de mise à jour.

## Nouveautés

- **Nouveau logo** : la roue et sa gemme, redessinées.
- **Réglages animés** : la bulle de l'onglet choisi glisse d'un onglet à l'autre.
- **Contour de la roue** : aucun par défaut, clair, noir, ou la couleur de votre choix.
- **Vos roues dans Couleurs** : chaque roue que vous créez a son onglet.

## À savoir

- **macOS** : macOS peut oublier les autorisations Enregistrement de l'écran et Accessibilité
  après la mise à jour : retirez Rutile de la liste avec « − », puis autorisez-le de nouveau.`;

function previewView(): UpdateView {
  const params = new URLSearchParams(window.location.search);
  const prompts: Record<string, UpdatePrompt> = {
    available: { step: "available", version: "1.5.0", current: "1.4.0", notes: PREVIEW_NOTES },
    downloading: { step: "downloading", version: "1.5.0", progress: 0.42 },
    installing: { step: "installing", version: "1.5.0" },
    uptodate: { step: "upToDate", current: "1.4.0" },
    error: {
      step: "failed",
      message:
        "Cette installation ne se met pas à jour toute seule : téléchargez la nouvelle version sur https://github.com/ThomasDlv0/rutile-app/releases/latest",
    },
  };
  return {
    platform: params.get("platform") ?? "macos",
    prompt: prompts[params.get("state") ?? "available"] ?? prompts.available,
  };
}

export function UpdateApp() {
  useLanguage();
  const [view, setView] = useState<UpdateView | null>(isTauri() ? null : previewView);
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!isTauri()) return;
    void updateView().then(setView);
    const unlisten = listen<UpdatePrompt>(UPDATE_PROMPT_EVENT, ({ payload }) =>
      setView((current) => current && { ...current, prompt: payload }),
    );
    return () => void unlisten.then((stop) => stop());
  }, []);

  // La fenêtre prend la hauteur de la page, à chaque changement d'état
  const ready = view !== null;
  useLayoutEffect(() => {
    const element = page.current;
    if (!isTauri() || !element) return;
    const fit = () => void fitUpdateWindow(Math.ceil(element.getBoundingClientRect().height));
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ready]);

  const prompt = view?.prompt ?? null;
  const busy = prompt?.step === "downloading" || prompt?.step === "installing";
  const later = () => {
    if (isTauri()) void dismissUpdate();
  };
  const accept = () => {
    if (isTauri()) void acceptUpdate();
    // Aperçu : l'état suivant, sans rien télécharger
    else if (prompt?.step === "available")
      setView((current) =>
        current && { ...current, prompt: { step: "downloading", version: prompt.version, progress: 0 } },
      );
  };

  // Échap : plus tard ; Entrée : le bouton principal. Un bouton qui a le focus garde la sienne
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLButtonElement) return;
      if (event.key === "Escape" && !busy) later();
      else if (event.key === "Enter" && prompt) {
        if (prompt.step === "available") accept();
        else if (!busy) later();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Aperçu : le téléchargement avance tout seul
  const previewProgress = !isTauri() && prompt?.step === "downloading";
  useEffect(() => {
    if (!previewProgress) return;
    const timer = window.setInterval(
      () =>
        setView((current) => {
          if (current?.prompt?.step !== "downloading") return current;
          const progress = ((current.prompt.progress ?? 0) + 0.04) % 1.04;
          return { ...current, prompt: { ...current.prompt, progress: Math.min(progress, 1) } };
        }),
      120,
    );
    return () => window.clearInterval(timer);
  }, [previewProgress]);

  if (!view) return null;

  return (
    <main
      ref={page}
      className="update"
      data-platform={view.platform}
      data-preview={!isTauri() || undefined}
    >
      {/* Barre de titre : elle déplace la fenêtre. macOS y pose ses propres boutons */}
      <div className="update-bar" data-tauri-drag-region>
        {view.platform !== "macos" && (
          <IconButton
            icon="cross"
            label={t(busy ? "update.close.hideTitle" : "update.button.close")}
            onClick={later}
          />
        )}
      </div>
      {prompt && <PromptView prompt={prompt} onLater={later} onAccept={accept} />}
    </main>
  );
}

function PromptView({
  prompt,
  onLater,
  onAccept,
}: {
  prompt: UpdatePrompt;
  onLater: () => void;
  onAccept: () => void;
}) {
  switch (prompt.step) {
    case "available":
      return (
        <>
          <Head title={t("update.available.title", { version: prompt.version })}>
            <p className="update-versions">
              {prompt.current}
              <Icon name="arrow" size={14} weight={2} />
              <strong>{prompt.version}</strong>
            </p>
          </Head>
          {prompt.notes && <Notes markdown={prompt.notes} />}
          <p className="update-note">{t("update.available.footnote")}</p>
          <div className="update-actions">
            <Button onClick={onLater}>{t("update.button.later")}</Button>
            <Button variant="primary" onClick={onAccept}>
              {t("update.button.install")}
            </Button>
          </div>
        </>
      );
    case "downloading": {
      const percent = prompt.progress === null ? null : Math.round(prompt.progress * 100);
      return (
        <>
          <Head title={t("update.downloading.title", { version: prompt.version })}>
            <Progress
              value={prompt.progress}
              label={
                percent === null
                  ? t("update.downloading.label")
                  : t("update.downloading.percent", { percent })
              }
            />
          </Head>
          <p className="update-note">{t("update.downloading.footnote")}</p>
          <div className="update-actions">
            <Button onClick={onLater}>{t("update.button.hide")}</Button>
          </div>
        </>
      );
    }
    case "installing":
      return (
        <Head title={t("update.installing.title", { version: prompt.version })}>
          <Progress value={null} label={t("update.installing.label")} />
        </Head>
      );
    case "upToDate":
      return (
        <>
          <Head badge="good" title={t("update.uptodate.title")}>
            <p>{t("update.uptodate.subtitle", { current: prompt.current })}</p>
          </Head>
          <div className="update-actions">
            <Button variant="primary" onClick={onLater}>
              {t("update.button.ok")}
            </Button>
          </div>
        </>
      );
    case "failed":
      return (
        <>
          <Head badge="bad" title={t("update.failed.title")}>
            <p className="update-message">{prompt.message}</p>
          </Head>
          <div className="update-actions">
            <Button
              onClick={() => {
                if (isTauri()) void openReleases();
              }}
            >
              {t("update.button.releases")}
            </Button>
            <Button variant="primary" onClick={onLater}>
              {t("update.button.close")}
            </Button>
          </div>
        </>
      );
  }
}

/** Logo et titre, à la même place dans tous les états ; la pastille dit comment ça s'est passé. */
function Head({
  badge,
  title,
  children,
}: {
  badge?: "good" | "bad";
  title: string;
  children: ReactNode;
}) {
  return (
    <header className="update-head">
      <span className="update-logo">
        <GemIcon size={56} />
        {badge && (
          <span className="update-badge" data-tone={badge}>
            <Icon name={badge === "good" ? "check" : "alert"} size={14} weight={2.5} />
          </span>
        )}
      </span>
      <div>
        <h1>{title}</h1>
        {children}
      </div>
    </header>
  );
}

/** Barre d'avancement ; sans valeur, elle défile. */
function Progress({ value, label }: { value: number | null; label: string }) {
  return (
    <div className="update-progress">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value === null ? undefined : Math.round(value * 100)}
        data-indeterminate={value === null || undefined}
      >
        <span style={value === null ? undefined : { width: `${Math.max(value, 0.02) * 100}%` }} />
      </div>
      <p>{label}</p>
    </div>
  );
}

function Notes({ markdown }: { markdown: string }) {
  const blocks = parseNotes(markdown);
  return (
    <div className="update-notes" tabIndex={0} aria-label={t("update.notes.label")}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "heading":
            return (
              <h2 key={index}>
                <Inlines inlines={block.inlines} />
              </h2>
            );
          case "paragraph":
            return (
              <p key={index}>
                <Inlines inlines={block.inlines} />
              </p>
            );
          case "list":
            return (
              <ul key={index}>
                {block.items.map((item, i) => (
                  <li key={i}>
                    <Inlines inlines={item} />
                  </li>
                ))}
              </ul>
            );
        }
      })}
    </div>
  );
}

function Inlines({ inlines }: { inlines: readonly Inline[] }) {
  return inlines.map((inline, index) =>
    inline.strong ? (
      <strong key={index}>{inline.text}</strong>
    ) : inline.em ? (
      <em key={index}>{inline.text}</em>
    ) : inline.code ? (
      <code key={index}>{inline.text}</code>
    ) : (
      <span key={index}>{inline.text}</span>
    ),
  );
}
