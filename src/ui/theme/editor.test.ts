import { describe, expect, it } from "vitest";
import { contrastWarnings } from "./checks";
import { canRedo, canUndo, copyOf, draftTokens, editDraft, redoDraft, startDraft, undoDraft } from "./editor";
import { THEME_IDS, THEMES, themeTokens } from "./themes";

const start = () => startDraft(copyOf(THEMES.dark, "Mine"));

describe("the theme editor's draft", () => {
  it("steps back and forward through changes, and one colour dragged is one step", () => {
    let h = start();
    expect(canUndo(h)).toBe(false);
    h = editDraft(h, "accent-primary", "#112233");
    h = editDraft(h, "accent-primary", "#223344");
    h = editDraft(h, "key-face", "#445566");
    expect(h.past).toHaveLength(2);
    h = undoDraft(h);
    expect(h.present.main["key-face"]).toBe(THEMES.dark.main["key-face"]);
    expect(h.present.main["accent-primary"]).toBe("#223344");
    h = undoDraft(h);
    expect(h.present.main["accent-primary"]).toBe(THEMES.dark.main["accent-primary"]);
    expect(canUndo(h)).toBe(false);
    expect(canRedo(h)).toBe(true);
    h = redoDraft(redoDraft(h));
    expect(h.present.main["key-face"]).toBe("#445566");
    expect(canRedo(h)).toBe(false);
  });

  it("drops what can be redone when something new is changed, and ignores a change that changes nothing", () => {
    let h = editDraft(start(), "name", "Other");
    h = undoDraft(h);
    h = editDraft(h, "scheme", "light");
    expect(canRedo(h)).toBe(false);
    expect(editDraft(h, "scheme", "light")).toBe(h);
  });

  it("makes a copy of a theme without touching it", () => {
    const h = editDraft(start(), "canvas", "#ffffff");
    expect(h.present.main.canvas).toBe("#ffffff");
    expect(THEMES.dark.main.canvas).toBe("#111111");
  });
});

describe("contrast warnings", () => {
  it("find nothing wrong in any built-in theme", () => {
    for (const id of THEME_IDS) expect(contrastWarnings(themeTokens(id)), id).toEqual([]);
  });

  it("say where a draft is hard to read", () => {
    const h = editDraft(editDraft(start(), "text-main", "#222222"), "key-legend", "#333333");
    const messages = contrastWarnings(draftTokens(h.present)).map((warning) => warning.message);
    expect(messages.some((m) => m.startsWith("Text on "))).toBe(true);
    expect(messages.some((m) => m.startsWith("Key legends on keys reads at"))).toBe(true);
  });
});
