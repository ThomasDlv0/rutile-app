/** Les pictogrammes de Rutile : une seule famille, au trait, sur une grille de 24. Ils servent
 * partout, sur la roue comme dans les réglages, dans la couleur du texte qui les entoure. */

/** Cadre commun des fenêtres, images et vidéos. */
const FRAME = "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z";
const CIRCLE = "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z";

const STROKES = {
  // Actions
  capture:
    "M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  zone: "M4 7.5V6a2 2 0 0 1 2-2h1.5M16.5 4H18a2 2 0 0 1 2 2v1.5M20 16.5V18a2 2 0 0 1-2 2h-1.5M7.5 20H6a2 2 0 0 1-2-2v-1.5M11 4h2M11 20h2M4 11v2M20 11v2",
  window: `${FRAME}M3 9h18`,
  screen: "M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8.5 21h7M12 17v4",
  timer: "M12 14v-4M9.5 2.5h5M12 21.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15Z",
  text: "M5 7.5V5h14v2.5M12 5v14M9 19h6",
  color:
    "M12.5 8.5 5 16v3h3l7.5-7.5M11 7l6 6M13 9l3.6-3.6a2.12 2.12 0 0 1 3 3L16 12",
  folder: "M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
  undo: "M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11",
  zip: "M5 4h14a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1ZM5.5 9v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V9M10 13h4",
  unzip:
    "M5.5 9v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V9M4 9h4M16 9h4M12 15.5V4M8.5 7.5 12 4l3.5 3.5",
  document:
    "M7 3h7l5 5v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM14 3v5h5M9 13h6M9 17h4",
  merge: "M6 4v3a5 5 0 0 0 5 5h1M18 4v3a5 5 0 0 1-5 5h-1M12 12v8M8.5 16.5 12 20l3.5-3.5",
  link: "M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.6l-1.6 1.6M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.6l1.6-1.6",
  copy: "M10 8.5h8.5a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2v-8.5a2 2 0 0 1 2-2ZM5 15.5a2 2 0 0 1-1.5-2V5a2 2 0 0 1 2-2H14a2 2 0 0 1 2 1.5",
  rename: "M4 16.5V20h3.5L18.7 8.8a2.12 2.12 0 0 0-3-3ZM13.5 8l3 3M13 20h7",
  number: "M9.5 4 7.5 20M16.5 4l-2 16M4.5 9h16M3.5 15h16",
  date: "M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM4 10h16M8 3v4M16 3v4",
  lowercase:
    "M3 18 7.5 6 12 18M4.5 14h6M20.5 11.5V18M20.5 14.75a2.75 3.25 0 1 1-5.5 0 2.75 3.25 0 0 1 5.5 0Z",
  clean: "M11 3.5 13 9l5.5 2-5.5 2-2 5.5L9 13l-5.5-2L9 9ZM18.5 16v4.5M16.25 18.25h4.5",
  image: `${FRAME}M3.5 16.5l5-5 8 8M13.5 16.5l2.5-2.5 4.5 4.5`,
  shrink: "M20 4l-6.5 6.5M13.5 5.5v5h5M4 20l6.5-6.5M10.5 18.5v-5h-5",
  expand: "M14.5 4H20v5.5M20 4l-6.5 6.5M9.5 20H4v-5.5M4 20l6.5-6.5",
  resize:
    "M4 9V6a2 2 0 0 1 2-2h3M15 4h3a2 2 0 0 1 2 2v3M20 15v3a2 2 0 0 1-2 2h-3M9 20H6a2 2 0 0 1-2-2v-3",
  compress:
    "M9 3.5V7a2 2 0 0 1-2 2H3.5M20.5 9H17a2 2 0 0 1-2-2V3.5M3.5 15H7a2 2 0 0 1 2 2v3.5M15 20.5V17a2 2 0 0 1 2-2h3.5",
  shield: "M12 3 5 5.75V11c0 4.7 2.9 8 7 10 4.1-2 7-5.3 7-10V5.75ZM9 12l2.25 2.25L15.25 10",
  video: `${FRAME}M10 9v6l5-3Z`,
  film: `${FRAME}M7.5 4v16M16.5 4v16M3 9h4.5M3 15h4.5M16.5 9H21M16.5 15H21`,
  music:
    "M9 17.5V6l11-2v11.5M9 17.5a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0ZM20 15.5a2.75 2.75 0 1 1-5.5 0 2.75 2.75 0 0 1 5.5 0Z",
  mute: "M11.5 5 7 9H3.5v6H7l4.5 4ZM21 9.5l-5 5M16 9.5l5 5",
  windows: `${FRAME}M12 4v16`,
  left: FRAME,
  right: FRAME,
  top: FRAME,
  bottom: FRAME,
  center: FRAME,
  apps: "M5.5 4h3A1.5 1.5 0 0 1 10 5.5v3A1.5 1.5 0 0 1 8.5 10h-3A1.5 1.5 0 0 1 4 8.5v-3A1.5 1.5 0 0 1 5.5 4ZM15.5 4h3A1.5 1.5 0 0 1 20 5.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 14 8.5v-3A1.5 1.5 0 0 1 15.5 4ZM5.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3A1.5 1.5 0 0 1 5.5 14ZM15.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3a1.5 1.5 0 0 1-1.5 1.5h-3a1.5 1.5 0 0 1-1.5-1.5v-3a1.5 1.5 0 0 1 1.5-1.5Z",
  play: "M8 5v14l11-7Z",
  terminal: "M5 7l5 5-5 5M12.5 17H19",
  globe: `${CIRCLE}M3 12h18M12 3c-4.7 5-4.7 13 0 18M12 3c4.7 5 4.7 13 0 18`,
  layers: "M12 4 3.5 8.5 12 13l8.5-4.5ZM4 12.5l8 4.25 8-4.25M4 16.5l8 4.25 8-4.25",
  message:
    "M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-6.5L8 20.5V17H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z",

  // Roues
  wheel: `${CIRCLE}M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 3v6M12 15v6M3 12h6M15 12h6`,
  bolt: "M13 3 5 13.5h6L10 21l9-11h-6.5Z",
  share:
    "M12 15V3.5M8 7.5l4-4 4 4M7.5 11H6a2 2 0 0 0-2 2v5.5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V13a2 2 0 0 0-2-2h-1.5",
  star: "m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8Z",

  // Interface
  list: "M9.5 6.5H20M9.5 12H20M9.5 17.5H20M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01",
  sliders:
    "M4 7h8.5M17.5 7H20M4 17h2.5M11.5 17H20M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  palette:
    "M12 3a9 9 0 1 0 0 18c1.3 0 2-.9 1.7-2.1-.4-1.5.5-2.7 2-2.7h1.8a3.5 3.5 0 0 0 3.5-3.5C21 7.3 17 3 12 3Z",
  convert: "M4 8h15l-3.5-3.5M20 16H5l3.5 3.5",
  keyboard:
    "M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM7 10h.01M10.35 10h.01M13.65 10h.01M17 10h.01M8 14h8",
  shake:
    "M9.5 5h5a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 17.5v-11A1.5 1.5 0 0 1 9.5 5ZM4.5 8.5c-1 2.2-1 4.8 0 7M19.5 8.5c1 2.2 1 4.8 0 7",
  target: CIRCLE,
  plus: "M12 5v14M5 12h14",
  check: "m5 12.5 4.5 4.5L19 7.5",
  cross: "M6.5 6.5l11 11M17.5 6.5l-11 11",
  alert: "M12 5.5v8",
  arrow: "M4 12h15.5M13.5 6l6 6-6 6",
  back: "M14.5 5.5 8 12l6.5 6.5",
  chevron: "m7 9.5 5 5 5-5",
  hidden:
    "M4 4l16 16M9.6 5.8A9.3 9.3 0 0 1 12 5.5c4.7 0 8.2 3.6 9.5 6.5a13.4 13.4 0 0 1-2.7 3.9M6.6 7.3A13.6 13.6 0 0 0 2.5 12c1.3 2.9 4.8 6.5 9.5 6.5a9.6 9.6 0 0 0 4.4-1.1M10.1 10.1a2.7 2.7 0 0 0 3.8 3.8",
  trash:
    "M4.5 7h15M9.5 4h5M6.5 7l.7 11.2a2 2 0 0 0 2 1.8h5.6a2 2 0 0 0 2-1.8L17.5 7M10 11v5M14 11v5",
  pencil: "M4 16.5V20h3.5L18.7 8.8a2.12 2.12 0 0 0-3-3ZM13.5 8l3 3",
  grip: "",
} as const;

export type IconName = keyof typeof STROKES;

/** Partie pleine de quelques pictogrammes : la moitié d'écran visée, le centre d'une cible. */
const FILLS: Partial<Record<IconName, string>> = {
  image: "M15.5 10a1.4 1.4 0 1 0 0-2.8 1.4 1.4 0 0 0 0 2.8Z",
  alert: "M12 18.75a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z",
  left: "M6 7h4.5a.5.5 0 0 1 .5.5v9a.5.5 0 0 1-.5.5H6Z",
  right: "M13.5 7H18v10h-4.5a.5.5 0 0 1-.5-.5v-9a.5.5 0 0 1 .5-.5Z",
  top: "M6 7h12v4a.5.5 0 0 1-.5.5h-11A.5.5 0 0 1 6 11Z",
  bottom: "M6.5 12.5h11a.5.5 0 0 1 .5.5v4H6v-4a.5.5 0 0 1 .5-.5Z",
  center: "M9 8.75h6a.75.75 0 0 1 .75.75v5a.75.75 0 0 1-.75.75H9a.75.75 0 0 1-.75-.75v-5A.75.75 0 0 1 9 8.75Z",
  target: "M12 15.25a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5Z",
  palette:
    "M7.5 13.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5ZM10.5 9a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5ZM15.25 9.5a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z",
  grip: "M9 7.5A1.5 1.5 0 1 0 9 4.5a1.5 1.5 0 0 0 0 3ZM15 7.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM9 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM15 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM9 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM15 19.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
};

export function Icon({
  name,
  size = 20,
  weight = 1.75,
}: {
  name: IconName;
  size?: number;
  /** Épaisseur du trait, sur la grille de 24 : plus forte pour un petit pictogramme. */
  weight?: number;
}) {
  const fill = FILLS[name];
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={weight}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={STROKES[name]} />
      {fill && <path d={fill} fill="currentColor" stroke="none" />}
    </svg>
  );
}
