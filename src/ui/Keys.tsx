/** Un raccourci écrit touche par touche, comme sur le clavier. */

/** Touches d'un raccourci tel que Rust l'écrit : « ⌘⇧Espace » ou « Ctrl+Maj+Espace ». */
export function keysOf(label: string): string[] {
  const symbols = label.match(/^[⌃⌥⇧⌘]+/)?.[0] ?? "";
  // Un « + » en dernière place est la touche elle-même
  const names = label.slice(symbols.length).split(/\+(?=.)/);
  return [...symbols, ...names].filter((key) => key !== "");
}

export function Keys({ keys }: { keys: readonly string[] }) {
  return (
    <span className="keys">
      {keys.map((key) => (
        <kbd key={key}>{key}</kbd>
      ))}
    </span>
  );
}
