// The themes the person made in the theme editor (todo 34): kept in this
// browser with the other settings, each its twelve main colours as a built-in
// theme has (themes.ts works every other token out). Registered with themes.ts
// as they are loaded and changed, so a custom theme is chosen, worn and printed
// like any other.

import { createSetting, SETTING_KEYS } from "../settings";
import { setCustomThemes, type Main, type Scheme, type ThemeDef } from "./themes";

export interface CustomTheme {
  id: string;
  name: string;
  scheme: Scheme;
  main: Main;
}

export const MAIN_NAMES = [
  "bg-base", "bg-surface", "text-main", "text-muted", "accent-primary", "canvas",
  "key-face", "key-legend", "select", "special-custom", "special-bluetooth", "special-action",
] as const satisfies readonly (keyof Main)[];

const HEX = /^#[0-9a-f]{6}$/i;

/** The valid themes in what is stored; anything else (an unknown scheme, a colour that is not #rrggbb) is dropped. */
export function parseCustomThemes(raw: string | null): CustomTheme[] {
  try {
    const list: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    return list.flatMap((item): CustomTheme[] => {
      if (typeof item !== "object" || item === null) return [];
      const { id, name, scheme, main } = item as Record<string, unknown>;
      if (typeof id !== "string" || !/^custom-\d+$/.test(id) || seen.has(id)) return [];
      if (typeof name !== "string" || !name.trim() || (scheme !== "dark" && scheme !== "light")) return [];
      if (typeof main !== "object" || main === null) return [];
      const colours = main as Record<string, unknown>;
      if (!MAIN_NAMES.every((each) => typeof colours[each] === "string" && HEX.test(colours[each]))) return [];
      seen.add(id);
      return [{ id, name: name.trim().slice(0, 40), scheme, main: Object.fromEntries(MAIN_NAMES.map((each) => [each, colours[each]])) as unknown as Main }];
    });
  } catch {
    return [];
  }
}

const register = (list: readonly CustomTheme[]): readonly CustomTheme[] => {
  setCustomThemes(Object.fromEntries(list.map((theme): [string, ThemeDef] => [theme.id, theme])));
  return list;
};

export const customThemes = createSetting<readonly CustomTheme[]>(
  SETTING_KEYS.customThemes,
  (raw) => register(parseCustomThemes(raw)),
  JSON.stringify,
);

// First to listen, so every later listener sees the registered themes.
customThemes.subscribe(() => register(customThemes.get()));

/** Adds the theme, or replaces the one with its id. */
export function saveCustomTheme(theme: CustomTheme): void {
  const rest = customThemes.get().filter((each) => each.id !== theme.id);
  customThemes.set([...rest, theme].sort((a, b) => Number(a.id.slice(7)) - Number(b.id.slice(7))));
}

export const deleteCustomTheme = (id: string): void => customThemes.set(customThemes.get().filter((each) => each.id !== id));

/** The next id no custom theme has. */
export function newCustomId(): string {
  const taken = customThemes.get().map((each) => Number(each.id.slice(7)));
  return `custom-${Math.max(0, ...taken) + 1}`;
}
