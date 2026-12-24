import { describe, expect, it } from "vitest";
import { keysOf } from "./Keys";

describe("keysOf", () => {
  it("sépare les symboles de macOS du nom de la touche", () => {
    expect(keysOf("⌘⇧Espace")).toEqual(["⌘", "⇧", "Espace"]);
    expect(keysOf("⌃⌥F5")).toEqual(["⌃", "⌥", "F5"]);
  });

  it("sépare les noms de Windows et Linux", () => {
    expect(keysOf("Ctrl+Maj+Espace")).toEqual(["Ctrl", "Maj", "Espace"]);
  });

  it("garde la touche « + » entière", () => {
    expect(keysOf("Ctrl++")).toEqual(["Ctrl", "+"]);
    expect(keysOf("⌘+")).toEqual(["⌘", "+"]);
  });
});
