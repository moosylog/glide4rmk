// Keys: set several at once, or swap two. Pure.

import type { KeyboardImage } from "../sync/image";
import { KEY_ACTION, KEY_ACTION_INPUT } from "../model/action-catalog";
import { about, integer, list, object, type Infer } from "../model/schema";
import { failed, type Operation } from "./types";

/** The fields that name a key: its layer, row and column. */
export const PLACE = {
  layer: about(integer(0), "The key's layer, by its slot from 0."),
  row: about(integer(0), "The key's row in the keyboard's matrix."),
  col: about(integer(0), "The key's column in the keyboard's matrix."),
};

/** A key, by its layer and its place. */
export const KEY_PLACE = object(PLACE);
export type KeyPlace = Infer<typeof KEY_PLACE>;

/** A key and what it does. */
export const KEY_SET = object({ ...PLACE, action: KEY_ACTION });
export type KeySet = Infer<typeof KEY_SET>;

/** A key and what it does, a tap-hold's timing profile by its slot or its name. */
const KEY_SET_INPUT = object({ ...PLACE, action: KEY_ACTION_INPUT });
type KeySetInput = Infer<typeof KEY_SET_INPUT>;

/** The key's offset in its layer, or a message when there is no such key. */
export function offsetOf(image: KeyboardImage, cols: number, { layer, row, col }: KeyPlace): number | string {
  const cells = image.layers[layer];
  if (!cells) return `Layer ${layer} does not exist`;
  const offset = row * cols + col;
  if (col < 0 || col >= cols || row < 0 || offset >= cells.length) return `There is no key at row ${row}, column ${col}`;
  return offset;
}

/** The image with these keys set; a message when one does not exist. */
export function withKeys(image: KeyboardImage, cols: number, keys: readonly KeySet[]): KeyboardImage | string {
  const layers = [...image.layers];
  for (const key of keys) {
    const offset = offsetOf(image, cols, key);
    if (typeof offset === "string") return offset;
    if (layers[key.layer] === image.layers[key.layer]) layers[key.layer] = [...image.layers[key.layer]];
    layers[key.layer][offset] = key.action;
  }
  return { ...image, layers };
}

/** The keys with each tap-hold profile given by name replaced by its slot,
 *  or a sentence naming one that does not exist. */
function withProfileSlots(image: KeyboardImage, keys: readonly KeySetInput[]): KeySet[] | string {
  const slotOf = new Map((image.morseProfiles ?? []).flatMap((entry) => (entry ? [[entry.name, entry.index] as const] : [])));
  const out: KeySet[] = [];
  for (const key of keys) {
    const { action } = key;
    if (typeof action === "string" || !("TapHold" in action)) {
      out.push({ ...key, action });
      continue;
    }
    const [tap, hold, profile] = action.TapHold;
    const slot = typeof profile === "string" ? slotOf.get(profile) : profile;
    if (slot === undefined) return `there is no timing profile called ${profile}`;
    out.push({ ...key, action: { TapHold: [tap, hold, slot] } });
  }
  return out;
}

export const setKeys: Operation<{ keys: readonly KeySetInput[] }> = {
  name: "set_keys",
  description: "Sets keys to actions, as one change: a paste, a move, a whole layer.",
  input: object({ keys: about(list(KEY_SET_INPUT), "The keys and what each does; a tap-hold's timing profile may be given by its name.") }),
  run(image, input, facts) {
    // A Flow may name a tap-hold's timing profile instead of giving its slot.
    const keys = withProfileSlots(image, input.keys);
    if (typeof keys === "string") return failed(keys);
    const next = withKeys(image, facts.cols, keys);
    return typeof next === "string" ? failed(next) : { ok: true, image: next };
  },
};

export const swapKeys: Operation<{ a: KeyPlace; b: KeyPlace }> = {
  name: "swap_keys",
  description: "Swaps the actions of two keys, on one layer or across layers.",
  input: object({ a: about(KEY_PLACE, "One key."), b: about(KEY_PLACE, "The other key.") }),
  run(image, { a, b }, facts) {
    const from = offsetOf(image, facts.cols, a);
    const to = offsetOf(image, facts.cols, b);
    if (typeof from === "string") return failed(from);
    if (typeof to === "string") return failed(to);
    const next = withKeys(image, facts.cols, [
      { ...a, action: image.layers[b.layer][to] },
      { ...b, action: image.layers[a.layer][from] },
    ]);
    return typeof next === "string" ? failed(next) : { ok: true, image: next };
  },
};
