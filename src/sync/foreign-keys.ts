// Keys a keyboard would take for others, or refuse (ADR 0132): the fork's own
// on a keyboard on standard RMK, and a key only standard RMK knows anywhere
// else. Every change of what you want passes here (`commitImage`, `judgedEdit`,
// an imported file), so none reaches a keyboard whoever asks: what holds such a
// key stays as it was, the rest of the change goes on, and the answer names it. Pure.

import { sameValue } from "../model/deep-equal";
import { foreignAction } from "../model/standard-rmk";
import type { MacroOp } from "../model/wire";
import type { KeyboardImage } from "./image";
import { withValues, type SyncItem } from "./items";
import type { PatchEntry } from "./patch";

/** What a change becomes on this keyboard, and what was left out of it, in words. */
export interface Known<T> {
  value: T;
  left: string[];
}

const TABLE_WORDS = { combos: "combo", morse: "tap pattern", forks: "fork" } as const;

/** An item's new value as this keyboard can hold it: its value `before` where it cannot. */
function knownValue(item: SyncItem, before: unknown, after: unknown, cols: number, extended: boolean): Known<unknown> {
  const kept = (where: string): Known<unknown> => {
    const what = foreignAction(after, extended);
    return what === null ? { value: after, left: [] } : { value: before, left: [`${what} (${where})`] };
  };
  switch (item.kind) {
    case "key":
      return kept(`layer ${item.layer}, r${Math.floor(item.offset / cols)} c${item.offset % cols}`);
    case "encoder":
      return kept(`layer ${item.layer}, encoder ${item.id}`);
    case "slot":
      return kept(`${TABLE_WORDS[item.table]} ${item.index}`);
    case "macros":
      return knownMacros((before ?? []) as MacroOp[][], (after ?? []) as MacroOp[][], extended);
    default:
      return { value: after, left: [] };
  }
}

/** The macros are one item: each that cannot be held stays as it was, the others change. */
function knownMacros(before: readonly MacroOp[][], after: readonly MacroOp[][], extended: boolean): Known<MacroOp[][]> {
  const left: string[] = [];
  const value = after.map((ops, index) => {
    const what = foreignAction(ops, extended);
    if (what === null) return ops;
    left.push(`${what} (macro ${index})`);
    return before[index] ?? [];
  });
  if (left.length > 0) while (value.length > before.length && value.at(-1)?.length === 0) value.pop();
  return { value, left };
}

/** The entries of a patch as this keyboard can hold them; one left as it was drops out. */
export function knownPatch(patch: readonly PatchEntry[], held: (item: SyncItem) => unknown, cols: number, extended: boolean): Known<PatchEntry[]> {
  const left: string[] = [];
  const value = patch.flatMap((entry) => {
    const now = held(entry.item);
    const known = knownValue(entry.item, now, entry.after, cols, extended);
    left.push(...known.left);
    if (known.left.length === 0) return [entry];
    return sameValue(known.value, now) ? [] : [{ ...entry, after: known.value }];
  });
  return { value, left };
}

/** The image `after` a change (`patch`) as this keyboard can hold it. */
export function knownImage(after: KeyboardImage, patch: readonly PatchEntry[], cols: number, extended: boolean): Known<KeyboardImage> {
  const left: string[] = [];
  const back: { item: SyncItem; value: unknown }[] = [];
  for (const { item, before: was, after: now } of patch) {
    const known = knownValue(item, was, now, cols, extended);
    if (known.left.length === 0) continue;
    left.push(...known.left);
    back.push({ item, value: known.value });
  }
  return { value: back.length === 0 ? after : withValues(after, back), left };
}

/** How many are named before the rest is counted. */
const NAMED = 5;

/** What was left out, as one sentence; none when nothing was. */
export function leftOutWords(left: readonly string[]): string[] {
  if (left.length === 0) return [];
  const named = left.slice(0, NAMED).join("; ");
  const more = left.length > NAMED ? `; and ${left.length - NAMED} more` : "";
  return [`Left out, because this keyboard does not know ${left.length === 1 ? "it" : "them"}: ${named}${more}.`];
}
