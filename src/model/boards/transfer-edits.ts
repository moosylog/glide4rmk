// The mapping Convert uses to move keys from one MoErgo board to the other, as
// the person may change it (todo 33): which key of the board
// being converted lands on which key of the other, a key left out or a place
// left empty. Pure; the built-in map is `transferMap` (transfer.ts), the
// screen that edits and keeps it is `ui/properties/ConversionMapping.tsx`.

import { at, boardModelOf, parsePosition, type MatrixPosition, type MoErgoBoard } from "./transfer";

/** Source key (`row,col` on the board being converted) → its place on the other board. */
export type KeyMapping = ReadonlyMap<string, MatrixPosition>;

/** `mapping` with `source` sent to `destination` (a `row,col` on the other
 *  board), or left out when `destination` is null. A place holds one key: the
 *  key that held `destination` is left out. */
export function withKeyMoved(mapping: KeyMapping, source: string, destination: string | null): KeyMapping {
  const next = new Map(mapping);
  next.delete(source);
  if (destination === null) return next;
  for (const [other, place] of next) {
    if (at(place) === destination) next.delete(other);
  }
  next.set(source, parsePosition(destination));
  return next;
}

export function sameMapping(a: KeyMapping, b: KeyMapping): boolean {
  return a.size === b.size && [...a].every(([source, place]) => {
    const other = b.get(source);
    return other !== undefined && at(other) === at(place);
  });
}

/** What is kept: every pair, sorted, as JSON. */
export function mappingToJson(mapping: KeyMapping): string {
  return JSON.stringify([...mapping].map(([source, place]) => [source, at(place)]).sort());
}

/** The mapping kept as `raw`, or null when nothing is kept or it does not fit
 *  the two boards (an unknown key, a place used twice): then the built-in one stands. */
export function mappingFromJson(raw: string | null, from: MoErgoBoard, to: MoErgoBoard): KeyMapping | null {
  if (!raw) return null;
  try {
    const pairs: unknown = JSON.parse(raw);
    if (!Array.isArray(pairs)) return null;
    const sources = boardModelOf(from).physical;
    const places = boardModelOf(to).physical;
    const mapping = new Map<string, MatrixPosition>();
    const used = new Set<string>();
    for (const pair of pairs) {
      if (!Array.isArray(pair) || typeof pair[0] !== "string" || typeof pair[1] !== "string") return null;
      const [source, place] = pair as [string, string];
      if (!sources.has(source) || !places.has(place) || mapping.has(source) || used.has(place)) return null;
      used.add(place);
      mapping.set(source, parsePosition(place));
    }
    return mapping;
  } catch {
    return null;
  }
}
