// Is a theme legible? The pairs of colours a theme must keep apart, with the
// contrast each needs: text 4.5:1 (WCAG AA), what is only seen 3:1. themes.test.ts
// holds every built-in theme to them; the theme editor (todo 34) shows a draft's
// failures as warnings, in words.

import { contrast, type ThemeTokens } from "./themes";

export interface ContrastPair {
  fg: string;
  on: readonly string[];
  min: number;
}

const surfaces = ["bg", "well", "panel", "raised", "hover"];
const cards = ["bg", "panel", "raised"];

export const CONTRAST_PAIRS: readonly ContrastPair[] = [
  { fg: "ink", on: surfaces, min: 4.5 },
  { fg: "mute", on: surfaces, min: 4.5 },
  { fg: "faint", on: cards, min: 4.5 },
  { fg: "accent", on: cards, min: 4.5 },
  { fg: "danger", on: cards, min: 4.5 },
  { fg: "ok", on: cards, min: 4.5 },
  { fg: "warn", on: cards, min: 4.5 },
  { fg: "macro-release", on: cards, min: 4.5 },
  { fg: "cap-ink", on: ["cap"], min: 4.5 },
  { fg: "cap-ink-dim", on: ["cap"], min: 3 },
  // Primary buttons: on-accent text on the accent fill.
  { fg: "on-accent", on: ["accent-fill", "accent-deep"], min: 4.5 },
  // The selected key's outline against the canvas.
  { fg: "select", on: ["well"], min: 3 },
];

const WHAT: Record<string, string> = {
  ink: "Text", mute: "Muted text", faint: "Faint text", accent: "Accent text", danger: "Error text",
  ok: "Success text", warn: "Warning text", "macro-release": "Macro release text", "cap-ink": "Key legends",
  "cap-ink-dim": "Dimmed key legends", "on-accent": "Button text", select: "The selected key's outline",
};
const WHERE: Record<string, string> = {
  bg: "the app background", well: "the keyboard's canvas", panel: "panels", raised: "cards", hover: "hovered rows",
  cap: "keys", "accent-fill": "buttons", "accent-deep": "pressed buttons",
};

export interface ContrastWarning {
  fg: string;
  message: string;
}

/** What a theme's tokens fail: for each pair that falls short, its worst surface, in words. */
export function contrastWarnings(tokens: ThemeTokens): ContrastWarning[] {
  return CONTRAST_PAIRS.flatMap(({ fg, on, min }) => {
    const worst = on.map((surface) => ({ surface, ratio: contrast(tokens[fg], tokens[surface]) })).sort((a, b) => a.ratio - b.ratio)[0];
    if (worst.ratio >= min) return [];
    return [{ fg, message: `${WHAT[fg]} on ${WHERE[worst.surface]} reads at ${worst.ratio.toFixed(1)}:1; ${min}:1 is comfortable.` }];
  });
}
