// GLIDE4RMK Guard reads every file before it is saved (ADR 0036): the text is
// parsed with the same reader that opens a file, and what it reads back as is
// compared with what was meant to be saved. A file that would not open, or
// would open as something else, never leaves the app unnoticed.
//
// The comparison covers what the format holds. MoErgo JSON holds the keymap and
// the behaviors, not lights, trackpads or timing settings. What the keyboard
// reports but a file does not keep (the trackpads' revision counter, unused
// slots after the last one in each table, the scene table's order, a prior-idle
// time reported twice, fields left unset) is set aside first. Pure.

import { sameValue } from "../model/deep-equal";
import { comboIsEmpty } from "../model/combos";
import { parseDocument } from "./document";
import type { ConfigFormat, ExtensionCatalog, RuntimeSnapshot } from "./document";
import type { LayerMetadata, LightingTopology } from "../session/types";
import { WHOLE_ITEMS } from "../sync/kinds";
import { ITEM_RECORDS } from "../sync/kinds/records";
import { layerMetadata } from "../sync/kinds/layer-metadata";

export type SavedCheck =
  | { ok: true }
  /** The reader refuses the file: `reason` is its own words. */
  | { ok: false; opens: false; reason: string }
  /** It opens, but as something else: what differs, in words, the first few. */
  | { ok: false; opens: true; differences: string[] };

/** How many differences a check names; more are counted. */
const NAMED = 5;

/** What the file is read back as, against what was meant (`meant`, the snapshot it was rendered from). */
export function checkSaved(
  text: string,
  meant: RuntimeSnapshot,
  catalog: ExtensionCatalog,
  format: ConfigFormat,
  topology?: LightingTopology,
): SavedCheck {
  let back: RuntimeSnapshot;
  try {
    back = parseDocument(text, catalog, topology).snapshot;
  } catch (error) {
    return { ok: false, opens: false, reason: error instanceof Error ? error.message : String(error) };
  }
  // Firmware that keeps no layer names gives the file none to hold; the reader numbers them.
  const names = layerMetadata.file.keys[0];
  const read = (meant as unknown as Record<string, unknown>)[names] === undefined ? { ...back, [names]: undefined } : back;
  const differences = differencesBetween(comparable(meant, format), comparable(read, format), meant);
  if (differences.length === 0) return { ok: true };
  const named = differences.slice(0, NAMED);
  if (differences.length > NAMED) named.push(`and ${differences.length - NAMED} more`);
  return { ok: false, opens: true, differences: named };
}

type Behaviors = NonNullable<RuntimeSnapshot["behaviors"]>;
type Lighting = NonNullable<RuntimeSnapshot["lighting"]>;

/** An unused slot: nothing in it but empty lists, "No", false and 0. */
function vacant(value: unknown): boolean {
  if (value === null || value === undefined || value === "No" || value === false || value === 0) return true;
  if (Array.isArray(value)) return value.every(vacant);
  if (typeof value === "object") return Object.values(value).every(vacant);
  return false;
}

/** A table without its unused slots after the last one in use. */
function used<T>(table: readonly T[] | undefined, unused: (slot: T) => boolean = vacant): T[] {
  const kept = [...(table ?? [])];
  while (kept.length > 0 && unused(kept.at(-1)!)) kept.pop();
  return kept;
}

/** A combo with no keys and no action is unused, whatever its layers. A fork with no
 *  trigger is unused, whatever its defaults (every layer, bindable). */
const noTrigger = (fork: NonNullable<Behaviors["forks"]>[number]) => vacant(fork.trigger);

/** The snapshot as far as the format can hold it, with what a file does not keep set aside. */
function comparable(snapshot: RuntimeSnapshot, format: ConfigFormat): RuntimeSnapshot {
  const behaviors = snapshot.behaviors && comparableBehaviors(snapshot.behaviors, format);
  if (format === "moergo-json") {
    return { ...snapshot, lighting: undefined, pointing: undefined, bluetooth_name: undefined, behaviors };
  }
  return {
    ...snapshot,
    behaviors,
    lighting: snapshot.lighting && comparableLighting(snapshot.lighting),
    pointing: snapshot.pointing && { ...snapshot.pointing, revision: 0 },
  };
}

function comparableBehaviors(behaviors: Behaviors, format: ConfigFormat): Behaviors {
  const kept: Behaviors = {
    ...behaviors,
    morses: used(behaviors.morses),
    combos: used(behaviors.combos, comboIsEmpty),
    forks: used(behaviors.forks, noTrigger),
    macros: used(behaviors.macros),
    // The lists a file need not keep unused entries at the end of, by their records.
    ...Object.fromEntries(
      ITEM_RECORDS.flatMap(({ file }) => (file?.section === "behaviors" && file.trimmed ? file.keys.map((key) => [key, used((behaviors as unknown as Record<string, unknown[] | undefined>)[key])]) : [])),
    ),
  };
  if (format === "moergo-json") {
    // MoErgo JSON keeps the behaviors a key names, not the keyboard's timing settings.
    const notKept = Object.fromEntries(WHOLE_ITEMS.flatMap(({ file }) => (file?.section === "behaviors" && !file.moergoJson ? [[file.key, undefined]] : [])));
    return { ...kept, ...notKept };
  }
  // The keyboard reports the prior-idle time twice; a file keeps it once, as the option.
  const idle = behaviors.options?.morse_prior_idle_ms;
  return { ...kept, config: behaviors.config && idle !== undefined ? { ...behaviors.config, morse_prior_idle_time_ms: idle } : behaviors.config };
}

function comparableLighting(lighting: Lighting): Lighting {
  const ordered: Record<string, unknown> = {};
  for (const { file } of ITEM_RECORDS) {
    if (file?.section !== "lighting" || !file.order) continue;
    for (const key of file.keys) {
      const values = lighting[key as keyof Lighting];
      ordered[key] = file.order(Array.isArray(values) ? values : []);
    }
  }
  return { ...lighting, ...ordered };
}

/** What a part of a file is called, for a person. */
const PARTS: Record<string, string> = {
  ...Object.fromEntries(ITEM_RECORDS.flatMap(({ file }) => (file?.section === "top" && !file.itemized ? file.keys.map((key) => [key, file.name]) : []))),
  ...Object.fromEntries(ITEM_RECORDS.flatMap(({ file }) => (file?.section === "behaviors" ? file.keys.map((key) => [`behaviors.${key}`, file.name]) : []))),
  lighting: "the lights",
  pointing: "the trackpad settings",
  bluetooth_name: "the Bluetooth name",
  rows: "the board's size",
  cols: "the board's size",
  "behaviors.morses": "the tap patterns",
  "behaviors.combos": "the combos",
  "behaviors.forks": "the forks",
  ...Object.fromEntries(WHOLE_ITEMS.flatMap(({ file }) => (file ? [[`${file.section}.${file.key}`, file.name]] : []))),
};

function differencesBetween(meant: RuntimeSnapshot, back: RuntimeSnapshot, named: RuntimeSnapshot): string[] {
  const found: string[] = [];
  const names = (named as unknown as Record<string, LayerMetadata[] | undefined>)[layerMetadata.file.keys[0]];
  const layerName = (layer: number) => names?.[layer]?.name || `layer ${layer}`;
  const layers = Math.max(meant.layers.length, back.layers.length);
  for (let layer = 0; layer < layers; layer += 1) {
    const want = meant.layers[layer];
    const got = back.layers[layer];
    if (!want || !got) {
      found.push(`${layerName(layer)} ${want ? "is missing" : "appears"} when the file is read back`);
      continue;
    }
    want.forEach((action, offset) => {
      if (sameValue(action, got[offset])) return;
      const row = Math.floor(offset / meant.cols);
      const col = offset % meant.cols;
      if (typeof action === "object" && "Unknown" in action) {
        found.push(`${layerName(layer)}, key r${row},c${col} is not in the file: GLIDE4RMK does not know this key`);
        return;
      }
      found.push(`${layerName(layer)}, key r${row},c${col} reads back as another key`);
    });
  }
  const parts = (snapshot: RuntimeSnapshot): Record<string, unknown> => ({
    ...Object.fromEntries(ITEM_RECORDS.flatMap(({ file }) => (file?.section === "top" && !file.itemized ? file.keys.map((key) => [key, (snapshot as unknown as Record<string, unknown>)[key]]) : []))),
    lighting: snapshot.lighting,
    pointing: snapshot.pointing,
    bluetooth_name: snapshot.bluetooth_name,
    rows: snapshot.rows,
    cols: snapshot.cols,
    ...Object.fromEntries(Object.entries(snapshot.behaviors ?? {}).map(([key, value]) => [`behaviors.${key}`, value])),
  });
  const want = parts(meant);
  const got = parts(back);
  const reported = new Set<string>();
  for (const key of new Set([...Object.keys(want), ...Object.keys(got)])) {
    if (sameValue(want[key], got[key])) continue;
    const words = PARTS[key] ?? key;
    if (reported.has(words)) continue;
    reported.add(words);
    // MoErgo's TOML holds the timings and the behavior options together, or neither (standard RMK has no options).
    if (got[key] === undefined) {
      found.push(`${words[0].toUpperCase()}${words.slice(1)} ${words.endsWith("s") ? "are" : "is"} not in the file`);
      continue;
    }
    found.push(`${words[0].toUpperCase()}${words.slice(1)} read${words.endsWith("s") && !words.endsWith("'s size") ? "" : "s"} back differently`);
  }
  return found;
}
