// The planner: what to write so the keyboard holds the layout you want, and
// nothing more (ADR 0012, docs/specs/sync.md). RMK stores every row it is sent, even
// an unchanged one, so only items that differ are listed. The order keeps the
// keyboard usable if writing stops part-way: what keys will point to is
// created first, keys and settings change next, what is no longer used goes
// last.

import { ITEM_RECORDS, stepRecordOf, type IndexedStep, type WholeStep } from "./kinds/records";
import type { KeyboardImage } from "./image";

/** A step of a plan: an item a record defines, written with its record's call
 *  (a row of keys, a slot, the scene table, a part stored whole …). */
export type SyncStep = IndexedStep | WholeStep;

export type { WholeStep } from "./kinds/records";

export type StepKind = SyncStep["kind"];

/** What to write, in order, so that `from` (what the keyboard holds) becomes
 *  `to`, on a keyboard `cols` columns wide: each record's steps in its phase,
 *  the records in their list's order within a phase (the keys by whole row,
 *  the layer names, the default layer, the layer lights, then the parts
 *  stored whole, the rules after the lights they sit over). */
export function planSync(from: KeyboardImage, to: KeyboardImage, cols: number): SyncStep[] {
  const phases = { create: [] as SyncStep[], change: [] as SyncStep[], remove: [] as SyncStep[] };
  for (const record of ITEM_RECORDS) {
    for (const { phase, step } of record.plan(from, to, cols)) phases[phase].push(step as SyncStep);
  }
  return [...phases.create, ...phases.change, ...phases.remove];
}

/** How many flash items a plan stores: a row counts its segments, every other step one. */
export function storedItems(steps: readonly SyncStep[]): number {
  return steps.reduce((sum, step) => sum + (stepRecordOf(step.kind)?.stored?.(step) ?? 1), 0);
}
