// The one write path (ADR 0012, docs/specs/sync.md): read, plan the difference, write it, read back.
export type { KeyboardImage, SlotTable } from "./image";
export type { SyncStep, WholeStep } from "./plan";
export type { ReviewArea, WholeItem, WholeKind, WritePhase } from "./kinds";

export { planSync } from "./plan";
export type { ItemChange, ItemKind, SyncItem } from "./items";
export { differences, itemKey, valueAt, withValues } from "./items";
export type { Patch, PatchEntry } from "./patch";
export { applyPatch, invertPatch, joinPatches, patchBetween, rebase } from "./patch";
export { conflicts } from "./conflicts";
export { knownImage, knownPatch, leftOutWords } from "./foreign-keys";
export type { FailedRead, ImageFeatures, ReadImage, ReadOptions, ReadPart, ReadSizes } from "./read";
export { isAbsent, partsOf, readImage, readSettings } from "./read";
export { mutableLighting } from "./lighting-state";
export type { SyncResult } from "./write";
export type { WriteProgress } from "../model/busy-state";
export { SyncStopped, syncTo, writePlan } from "./write";
