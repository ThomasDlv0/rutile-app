import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { t } from "../i18n";
import { videoSupport, type Settings, type VideoSupport } from "../ipc";
import { type Change, Row, Section, Slider, Status, TextWithCode } from "./controls";

const QUALITIES = [
  { label: "JPEG", key: "jpegQuality" },
  { label: "WebP", key: "webpQuality" },
  { label: "AVIF", key: "avifQuality" },
] as const;

export function ConversionTab({
  settings,
  error,
  change,
}: {
  settings: Settings;
  error?: string;
  change: Change;
}) {
  const [video, setVideo] = useState<VideoSupport | null>(
    isTauri() ? null : { available: true, installHint: "brew install ffmpeg" },
  );
  useEffect(() => {
    if (isTauri()) void videoSupport().then(setVideo);
  }, []);

  return (
    <>
      <Section
        title={t("settings.conversion.quality.title")}
        error={error}
        note={t("settings.conversion.quality.note")}
      >
        {QUALITIES.map(({ label, key }) => (
          <Row key={key} label={label}>
            <Slider
              label={t("settings.conversion.quality.aria", { format: label })}
              value={settings[key]}
              min={1}
              max={100}
              onCommit={(value) => change("quality", { [key]: value })}
            />
          </Row>
        ))}
      </Section>

      <Section title={t("settings.conversion.vector.title")}>
        <Row label="SVG" hint={t("settings.conversion.vector.note")} />
      </Section>

      <Section title={t("settings.conversion.videos.title")}>
        <Row
          label="FFmpeg"
          hint={
            video === null ? (
              t("settings.conversion.videos.searching")
            ) : video.available ? (
              t("settings.conversion.videos.available")
            ) : (
              <TextWithCode
                text={(command) => t("settings.conversion.videos.install", { command })}
                code={video.installHint}
              />
            )
          }
        >
          {video && (
            <Status tone={video.available ? "good" : "bad"}>
              {t(
                video.available
                  ? "settings.conversion.videos.installed"
                  : "settings.conversion.videos.missing",
              )}
            </Status>
          )}
        </Row>
      </Section>
    </>
  );
}
