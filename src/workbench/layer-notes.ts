// The layout's notes through a layer change (ADR 0094, 0118): what is kept per
// key goes with its layer, and the decorations of a layer the draft deletes wait
// on a shelf until the delete is dropped or has reached the keyboard. Pure.

import { notesFollowing, type LayoutNotes } from "../config/layout-notes";
import { layerSlotMapping } from "../model/layer-structure";
import { shelve, unshelve } from "../model/decorations";
import type { KeyboardImage } from "../sync";
import { orderTakingBack } from "./draft/layer-change";

/** The notes a layer operation changes (`order`: destination → source slot of
 *  `want`), with `base` what the keyboard holds. */
export function notesRewritten(notes: LayoutNotes, order: readonly number[], base: KeyboardImage, want: KeyboardImage): Partial<LayoutNotes> {
  const onKeyboard = new Map([...layerSlotMapping(base.metadata, want.metadata)].map(([from, to]) => [to, base.metadata[from].name]));
  const deleted = want.metadata.flatMap((layer, slot) => {
    const name = onKeyboard.get(slot);
    return layer.occupied && name !== undefined && !order.includes(slot) ? [{ slot, name }] : [];
  });
  const names = new Set(base.metadata.filter((layer) => layer.occupied).map((layer) => layer.name));
  return { ...notesFollowing(notes, order), shelvedDecorations: shelve(notes.shelvedDecorations, notes.decorations, deleted, names) };
}

/** The notes changed by taking the layers from `from`'s back to `to`'s (a
 *  discard, a forgotten draft); null when no layer moves. */
export function notesTakenBack(notes: LayoutNotes, from: KeyboardImage, to: KeyboardImage): Partial<LayoutNotes> | null {
  const order = orderTakingBack(from, to);
  if (!order) return null;
  const followed = notesFollowing(notes, order);
  const returned = to.metadata.flatMap((layer, slot) => (layer.occupied && order[slot] < 0 ? [{ slot, name: layer.name }] : []));
  return { ...followed, ...unshelve(notes.shelvedDecorations, followed.decorations ?? notes.decorations, returned) };
}
