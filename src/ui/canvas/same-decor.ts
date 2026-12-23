// Comparing a key's decor by value, so the memoized keys (keys.tsx) paint only what changed.

import { same } from "../../model/deep-equal";
import type { KeyDecor } from "./decor";

/** KeyDecor is a flat bag of values; comparing every key of both objects keeps
 *  this honest as the type grows, instead of a hand-written field list that
 *  silently stops covering it. */
export function sameDecor(a: KeyDecor, b: KeyDecor): boolean {
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof KeyDecor>) {
    if (!same(a[key], b[key])) return false;
  }
  return true;
}

/** Every key is rendered three times per paint (cap, ring, label), and a paint
 *  step rebuilds each decor object. Decor is therefore compared by value and
 *  everything else — including the canvas's own, deliberately stable handlers —
 *  by identity. */
export function samePropsWithDecor<P extends { decor: KeyDecor }>(a: P, b: P): boolean {
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)]) as Set<keyof P>) {
    if (key !== "decor" && !Object.is(a[key], b[key])) return false;
  }
  return sameDecor(a.decor, b.decor);
}
