import { afterEach, describe, expect, it } from "vitest";
import { customThemes, deleteCustomTheme, newCustomId, parseCustomThemes, saveCustomTheme } from "./custom";
import { normalizeTheme } from "./index";
import { allThemeIds, themeList, themeTokens, themesCss, THEMES } from "./themes";

const mine = (id: string, name = "Mine") => ({ id, name, scheme: "dark" as const, main: { ...THEMES.dark.main, "accent-primary": "#3366ff" } });

describe("the person's own themes", () => {
  afterEach(() => customThemes.set([]));

  it("are saved, worn like any theme, written as CSS and listed after the built-in ones", () => {
    expect(newCustomId()).toBe("custom-1");
    saveCustomTheme(mine("custom-1"));
    expect(newCustomId()).toBe("custom-2");
    expect(allThemeIds().at(-1)).toBe("custom-1");
    expect(normalizeTheme("custom-1")).toBe("custom-1");
    expect(themeTokens("custom-1")["accent-fill"]).toBe("#3366ff");
    expect(themesCss()).toContain(':root[data-theme="custom-1"] {');
    expect(themeList().at(-1)).toMatchObject({ id: "custom-1", name: "Mine", custom: true });
    expect(themeList()[0].custom).toBe(false);
  });

  it("replace the one with their id when saved again, and are gone when deleted", () => {
    saveCustomTheme(mine("custom-1"));
    saveCustomTheme(mine("custom-1", "Renamed"));
    expect(customThemes.get()).toHaveLength(1);
    expect(themeList().at(-1)?.name).toBe("Renamed");
    deleteCustomTheme("custom-1");
    expect(normalizeTheme("custom-1")).toBe("dark");
    expect(themesCss()).not.toContain("custom-1");
  });

  it("read back only what is a whole theme", () => {
    const good = mine("custom-3");
    const noColour = { ...good, id: "custom-4", main: { ...good.main, canvas: "red" } };
    const raw = JSON.stringify([good, noColour, { ...good, id: "dark" }, { ...good, id: "custom-5", scheme: "sepia" }, { ...good, id: "custom-6", name: " " }, null]);
    expect(parseCustomThemes(raw).map((theme) => theme.id)).toEqual(["custom-3"]);
    expect(parseCustomThemes("not json")).toEqual([]);
    expect(parseCustomThemes(null)).toEqual([]);
  });
});
