import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { normalizeTheme } from "./index";
import { CONTRAST_PAIRS } from "./checks";
import { THEME_IDS, contrast, keyTextOn, themeList, themeTokens, themesCss } from "./themes";

const css = readFileSync(fileURLToPath(new URL("../../../index.css", import.meta.url)), "utf8");

/** The token names index.css declares (Tailwind makes the utilities from these). */
function declaredTokens(): string[] {
  const start = css.indexOf("@theme {");
  const block = css.slice(start, css.indexOf("\n}", start));
  return [...block.matchAll(/--color-([a-z-]+):/g)].map((match) => match[1]).sort();
}

describe("themes", () => {
  it("each set exactly the tokens index.css declares", () => {
    for (const id of THEME_IDS) expect(Object.keys(themeTokens(id)).sort(), id).toEqual(declaredTokens());
  });

  it("are written as one CSS block each, chosen by <html data-theme>", () => {
    const text = themesCss();
    for (const id of THEME_IDS) expect(text).toContain(`:root[data-theme="${id}"] {`);
  });

  it("list dark themes first, each scheme with its Default first", () => {
    expect(themeList().map((theme) => `${theme.scheme}:${theme.name}`)).toEqual([
      "dark:Default Dark", "dark:Nebula", "dark:Volt", "light:Default Light", "light:Light", "light:Oat",
    ]);
  });

  it("fall back to Default Dark for anything that is not a theme, and keep saved dark and light", () => {
    expect(normalizeTheme("light")).toBe("light");
    expect(normalizeTheme("nebula")).toBe("nebula");
    expect(normalizeTheme("sepia")).toBe("dark");
    expect(normalizeTheme(null)).toBe("dark");
  });
});

for (const id of THEME_IDS) {
  describe(`${id} theme contrast`, () => {
    const tokens = themeTokens(id);
    for (const { fg, on, min } of CONTRAST_PAIRS) {
      for (const surface of on) {
        it(`${fg} on ${surface} is at least ${min}:1`, () => {
          expect(contrast(tokens[fg], tokens[surface])).toBeGreaterThanOrEqual(min);
        });
      }
    }
    it("has readable text on every special-key colour", () => {
      for (const kind of ["special-custom", "special-bluetooth", "special-action"]) {
        expect(contrast(keyTextOn(tokens[kind], tokens), tokens[kind]), kind).toBeGreaterThanOrEqual(4.5);
        expect(tokens[`${kind}-ink`], kind).toBe(keyTextOn(tokens[kind], tokens));
      }
    });
  });
}
