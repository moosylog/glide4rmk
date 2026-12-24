// How much of each limited table a layout uses, for Properties → Room: which
// rows there are (only what the keyboard has), which are nearly full and which
// come first. The capacities are the keyboard's; the counting is of what you
// want, unsent changes included. Pure.

import { comboIsEmpty } from "./combos";
import { layersInUse } from "./layer-metadata";
import { differentLights } from "./lighting/sources";
import { NEARLY, oneCellPerKey } from "./lighting/scene-budget";
import { macroTableSize } from "./macros";
import { forkIsEmpty, morseIsEmpty } from "./slots";
import type { LightingEffect, LightingSceneCell } from "./lighting-types";
import type { ComboDefinition, Fork, MacroOp, Morse } from "./wire";

/** The rows, in the order they are listed. */
export const ROOM_ROWS = [
  "keyLights", "differentLights", "macroText", "macros", "combos", "morse", "forks", "layers", "holdKeys", "rules", "timings",
] as const;
export type RoomRowId = (typeof ROOM_ROWS)[number];

/** Rows listed only when nearly full: most people never meet these limits. */
const ONLY_WHEN_NEARLY: ReadonlySet<RoomRowId> = new Set(["rules", "timings"]);

/** How many used rows "Plenty of room" shows before the rest are folded. */
const SHOWN = 3;

/** What the keyboard holds of each table; absent (or 0) when it has no such table. */
export type RoomLimits = Partial<Record<RoomRowId, number>>;

export interface RoomLayout {
  layers: readonly unknown[];
  metadata: readonly { occupied: boolean }[];
  scenes: readonly (Pick<LightingSceneCell, "layer" | "led_id"> & { effect: LightingEffect })[];
  macroOps: MacroOp[][];
  combos: readonly ComboDefinition[];
  morse: readonly Morse[];
  forks: readonly Fork[];
  holdKeys: number;
  rules: number;
  timings: number;
}

export interface RoomRow {
  id: RoomRowId;
  used: number;
  capacity: number;
  nearly: boolean;
  /** The layout puts something of its own here. */
  touched: boolean;
  /** Stored here but used by nothing. */
  unused: number;
}

/** The rows this keyboard and layout have. `unused`: behaviors nothing uses, by row. */
export function roomRows(layout: RoomLayout, limits: RoomLimits, unused: RoomLimits = {}): RoomRow[] {
  const cells = oneCellPerKey(layout.scenes);
  const macros = layout.macroOps.filter((ops) => ops.length > 0).length;
  const used: Record<RoomRowId, () => number> = {
    keyLights: () => cells.length,
    differentLights: () => differentLights(cells),
    // Every empty slot takes its length byte too.
    macroText: () => macroTableSize(layout.macroOps, limits.macros ?? layout.macroOps.length),
    macros: () => macros,
    combos: () => layout.combos.filter((combo) => !comboIsEmpty(combo)).length,
    morse: () => layout.morse.filter((morse) => !morseIsEmpty(morse)).length,
    forks: () => layout.forks.filter((fork) => !forkIsEmpty(fork)).length,
    layers: () => layersInUse(layout.layers, layout.metadata.length > 0 ? layout.metadata : null),
    holdKeys: () => layout.holdKeys,
    rules: () => layout.rules,
    timings: () => layout.timings,
  };
  return ROOM_ROWS.flatMap((id) => {
    const capacity = limits[id] ?? 0;
    if (capacity <= 0) return [];
    const count = used[id]();
    const nearly = count >= capacity * NEARLY;
    if (ONLY_WHEN_NEARLY.has(id) && !nearly) return [];
    const touched = id === "macroText" ? macros > 0 : count > 0;
    return [{ id, used: count, capacity, nearly, touched, unused: unused[id] ?? 0 }];
  });
}

export interface RoomGroups {
  /** Nearly full or over, fullest first. */
  check: RoomRow[];
  /** A few used rows with plenty left; the first few when none is used. */
  plenty: RoomRow[];
  /** The rest, folded. */
  rest: RoomRow[];
}

export function roomGroups(rows: readonly RoomRow[]): RoomGroups {
  const check = rows.filter((row) => row.nearly).sort((a, b) => b.used / b.capacity - a.used / a.capacity);
  const roomy = rows.filter((row) => !row.nearly);
  const used = roomy.filter((row) => row.touched || row.unused > 0);
  const plenty = (used.length > 0 ? used : roomy).slice(0, SHOWN);
  return { check, plenty, rest: roomy.filter((row) => !plenty.includes(row)) };
}

/** About how many more characters of macro text fit: a character takes two bytes. */
export const moreCharacters = (row: Pick<RoomRow, "used" | "capacity">): number => Math.max(0, Math.floor((row.capacity - row.used) / 2));
