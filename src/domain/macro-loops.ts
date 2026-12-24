// Macros that start each other and so never end. RMK queues a macro a step
// runs and plays it after the current one (`keyboard/macros.rs`), so a macro
// that reaches itself types for ever. A macro has two halves: what runs on the
// press (up to `PauseForRelease`) and what runs on the release (after it). A
// Tap step starts both halves of the macro it names, Press only the first,
// Release only the second. Pure.

import type { Action } from "../model/action-types";
import type { MacroOp } from "../model/wire";

type Half = 0 | 1;

const startedBy = (action: Action, halves: readonly Half[]): [number, Half][] =>
  typeof action !== "string" && "TriggerMacro" in action ? halves.map((half) => [action.TriggerMacro, half]) : [];

function starts(op: MacroOp): [number, Half][] {
  if (typeof op === "string") return [];
  if ("Tap" in op) return startedBy(op.Tap, [0, 1]);
  if ("Press" in op) return startedBy(op.Press, [0]);
  if ("Release" in op) return startedBy(op.Release, [1]);
  return [];
}

function halfOf(ops: readonly MacroOp[], half: Half): readonly MacroOp[] {
  const pause = ops.indexOf("PauseForRelease");
  if (pause < 0) return half === 0 ? ops : [];
  return half === 0 ? ops.slice(0, pause) : ops.slice(pause + 1);
}

/** The macros that run for ever once started: they reach themselves. A macro
 *  that only starts such a loop is not listed. In slot order. */
export function loopingMacros(macros: readonly (readonly MacroOp[])[]): number[] {
  const next = (node: number): number[] =>
    halfOf(macros[node >> 1] ?? [], (node & 1) as Half)
      .flatMap(starts)
      .filter(([macro]) => macro < macros.length)
      .map(([macro, half]) => macro * 2 + half);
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
