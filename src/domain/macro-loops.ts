// Macros that start each other and so never end. RMK queues a macro a step
// runs and plays it after the current one (`keyboard/macros.rs`), so a macro
// that reaches itself types for ever. A macro has two halves: what runs on the
// press (up to `PauseForRelease`) and what runs on the release (after it). A
// Tap step starts both halves of the macro it names, Press only the first,
// Release only the second. Pure.

import { macroHalfStarts, type MacroSteps } from "./sources";

/** The macros that run for ever once started: they reach themselves. A macro
 *  that only starts such a loop is not listed. In slot order. */
export function loopingMacros(macros: readonly MacroSteps[]): number[] {
  // A node is one half of one macro: `macro * 2`, plus 1 for the release half.
  const edges = macros.flatMap(macroHalfStarts);
  const next = (node: number): number[] => (edges[node] ?? []).filter((to) => to < edges.length);
  const reaches = (from: number): boolean => {
    const seen = new Set<number>();
    const open = next(from);
    while (open.length > 0) {
      const node = open.pop()!;
      if (node === from) return true;
      if (seen.has(node)) continue;
      seen.add(node);
      open.push(...next(node));
    }
    return false;
  };
  return macros.flatMap((_, macro) => (reaches(macro * 2) || reaches(macro * 2 + 1) ? [macro] : []));
}
