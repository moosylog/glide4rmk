// The colors a layout uses, for the one color field (ADR 0122): which they are,
// where each is used, and changing one everywhere. Two palettes behind one
// interface, never mixed: "key", the Background and Color a key is given on
// screen (model/decorations.ts), and "light", what the LEDs and status lights
// show. A color is `#rrggbb` (a key's may be `#rrggbbaa`), compared ignoring
// case and listed in lower case. Pure.

import type { Decorations, KeyDecoration } from "./decorations";
import type { LightingOverlayCell } from "./lighting-types";
import { hexToRgb, rgbToHex } from "./lighting/color";
import { buildEffect, effectKind, effectRgb, effectTiming } from "./lighting/effect";
import type { Rules } from "./lighting/rules";

/** How many of your colors are offered, most used first; more can be in use. */
const YOUR_COLORS = 12;

export interface ColorPalette<Change> {
  /** The colors in use that are not among `except`, most used first. */
  used(except?: readonly string[]): string[];
  /** On how many keys, and on how many layers, a color is used. */
  usage(color: string): { keys: number; layers: number };
  /** `from` turned into `to` on every key of every layer: how many keys changed, and what to write. */
  recolor(from: string, to: string): { count: number; change: Change };
}

/** One colored place: `at` names the key (or rule) it is counted as. */
interface ColorUse {
  color: string;
  at: string;
  layer?: number;
}

function counted<Change>(uses: readonly ColorUse[], recolor: ColorPalette<Change>["recolor"]): ColorPalette<Change> {
  const places = new Map<string, Set<string>>();
  const layers = new Map<string, Set<number>>();
  for (const { color, at, layer } of uses) {
    const key = color.toLowerCase();
    places.set(key, (places.get(key) ?? new Set()).add(at));
    if (layer !== undefined) layers.set(key, (layers.get(key) ?? new Set()).add(layer));
  }
  return {
    used(except = []) {
      const skip = new Set(except.map((color) => color.toLowerCase()));
      return [...places]
        .filter(([color]) => !skip.has(color))
        .sort(([, a], [, b]) => b.size - a.size)
        .slice(0, YOUR_COLORS)
        .map(([color]) => color);
    },
    usage(color) {
      const key = color.toLowerCase();
      return { keys: places.get(key)?.size ?? 0, layers: layers.get(key)?.size ?? 0 };
    },
    recolor,
  };
}

/** A decoration's colored fields. */
const KEY_COLOR_FIELDS = ["background", "color"] as const;

/** The key palette: each decorated key's background and text color. */
export function keyPalette(decorations: Decorations): ColorPalette<Decorations> {
  const uses = Object.entries(decorations).flatMap(([at, decoration]) =>
    KEY_COLOR_FIELDS.flatMap((field) => {
      const color = decoration[field];
      return color ? [{ color, at, layer: Number(at.split(".")[0]) }] : [];
    }),
  );
  return counted(uses, (from, to) => {
    const wanted = from.toLowerCase();
    let count = 0;
    const change: Record<string, KeyDecoration> = {};
    for (const [at, decoration] of Object.entries(decorations)) {
      const hits = KEY_COLOR_FIELDS.filter((field) => decoration[field]?.toLowerCase() === wanted);
      if (hits.length) count += 1;
      change[at] = hits.length ? { ...decoration, ...Object.fromEntries(hits.map((field) => [field, to])) } : decoration;
    }
    return { count, change };
  });
}

export interface LightRecolor {
  /** The cells to paint, per layer that has any. */
  layers: { layer: number; cells: LightingOverlayCell[] }[];
  /** The whole rule table after the change; null when it does not change. */
  rules: Rules | null;
}

/** A lit color; black is Off, not a color. */
const lit = (effect: LightingOverlayCell["effect"]) => {
  const color = effectRgb(effect);
  return color.r || color.g || color.b ? rgbToHex(color) : null;
};

/** Whether a rule's color is one you picked: connection lights show the status preset's own. */
const picked = (rule: Rules[number]) => !rule.connection;

/** The light palette: every layer's stored cells (by layer) and the rules you colored. */
export function lightPalette(cellsByLayer: readonly (readonly LightingOverlayCell[])[], rules: Rules): ColorPalette<LightRecolor> {
  const uses = [
    ...cellsByLayer.flatMap((cells, layer) =>
      cells.flatMap((cell) => {
        const color = lit(cell.effect);
        return color ? [{ color, at: `${layer}.${cell.led_id}`, layer }] : [];
      }),
    ),
    ...rules.filter(picked).flatMap((rule, index) => {
      const color = lit(rule.cell.effect);
      return color ? [{ color, at: `rule.${index}` }] : [];
    }),
  ];
  return counted(uses, (from, to) => {
    const wanted = from.toLowerCase();
    const next = hexToRgb(to);
    if (!next) return { count: 0, change: { layers: [], rules: null } };
    const recolored = <Cell extends Pick<LightingOverlayCell, "effect">>(cell: Cell): Cell => ({
      ...cell,
      effect: buildEffect(effectKind(cell.effect), next, effectTiming(cell.effect)),
    });
    const layers = cellsByLayer.flatMap((cells, layer) => {
      const hits = cells.filter((cell) => lit(cell.effect) === wanted).map(recolored);
      return hits.length ? [{ layer, cells: hits }] : [];
    });
    let changedRules = 0;
    const table = rules.map((rule) => {
      if (!picked(rule) || lit(rule.cell.effect) !== wanted) return rule;
      changedRules += 1;
      return { ...rule, cell: recolored(rule.cell) };
    });
    const count = layers.reduce((sum, each) => sum + each.cells.length, changedRules);
    return { count, change: { layers, rules: changedRules ? table : null } };
  });
}
