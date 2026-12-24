// Names two things share, so nobody can tell which is which: layers, and each
// kind of behavior and combo. Pure.

import type { Ref } from "./refs";
import { refKey } from "./refs";

/** One named thing: a layer, a slot. */
export interface Named {
  ref: Ref;
  name: string;
}

/** Layers are told apart as they are written; behaviors and combos in any case. */
const sameAs = ({ ref, name }: Named) => `${ref.kind}:${ref.kind === "layer" ? name.trim() : name.trim().toLowerCase()}`;

function counts(names: readonly Named[]): Map<string, Named[]> {
  const groups = new Map<string, Named[]>();
  for (const named of names) {
    if (!named.name.trim()) continue;
    const group = groups.get(sameAs(named));
    if (group) group.push(named);
    else groups.set(sameAs(named), [named]);
  }
  return groups;
}

/** The names more things share after a change than before, each with one of
 *  those things (one the change named, where there is one). */
export function newDuplicates(before: readonly Named[], after: readonly Named[]): Named[] {
  const was = counts(before);
  return [...counts(after)].flatMap(([key, group]) => {
    const earlier = was.get(key) ?? [];
    if (group.length < 2 || group.length <= earlier.length) return [];
    const known = new Set(earlier.map(({ ref }) => refKey(ref)));
    return [group.find(({ ref }) => !known.has(refKey(ref))) ?? group[group.length - 1]];
  });
}
