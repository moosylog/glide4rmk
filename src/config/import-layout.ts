// A layout file over what you want: the image you want after importing it,
// and what that changes or cannot hold, in words. Every part the file
// describes replaces the wanted one; a part it is silent on (`undefined`) is
// left alone, so an older file never clears what it predates. A part this
// keyboard cannot hold is reported as skipped rather than dropped. Pure.

import { sameValue } from "../model/deep-equal";
import { normalizePointingConfig, pointingConfigsEqual } from "../model/pointing";
import { partOf, WHOLE_ITEMS, type FileLimits } from "../sync/kinds";
import { ITEM_RECORDS } from "../sync/kinds/records";
import type { FileContext, FileReports, FileSection } from "../sync/kinds/indexed";
import type { KeyboardImage } from "../sync/image";
import type { ConnectedBundle } from "../model/workbench-state";
import type { DeviceCapabilities } from "../model/wire";
import type { RuntimeSnapshot } from "./document";

export interface ImportedLayout {
  /** What you want once the file is imported. */
  image: KeyboardImage;
  changedKeys: number;
  /** What the file changes besides keys, in writing order. */
  applied: string[];
  /** What the file asked for that this keyboard cannot hold. Reported rather
   *  than dropped: silence would read as success. */
  skipped: string[];
}

/** The keyboard's facts an import is checked against. */
export interface LayoutLimits {
  caps: Pick<DeviceCapabilities, "max_macros" | "macro_space_size" | "max_morses" | "max_combos" | "max_forks">;
  /** How many profiles it keeps, and the slot counts the read found. */
  capacities: Pick<ConnectedBundle, "morseProfileCapacity" | "sizes">;
  state: { reports: FileReports };
  /** Why the pointing configuration could not be read, when it could not. */
  pointingUnread?: string;
}

interface Build {
  image: KeyboardImage;
  applied: string[];
  skipped: string[];
}

const plural = (count: number, noun: string) => `${count} ${noun}${count === 1 ? "" : "s"}`;

export function layoutOnto(snapshot: RuntimeSnapshot, want: KeyboardImage, limits: LayoutLimits): ImportedLayout {
  const build: Build = { image: want, applied: [], skipped: [] };
  const context = contextOf(limits);
  behaviorsOnto(build, snapshot, limits, context);
  pointingOnto(build, snapshot, limits);
  const changedKeys = keysOnto(build, snapshot);
  filedOnto(build, snapshot, "top", context);
  // A MoErgo backup carries no lighting; a `glove80.toml` describes the whole managed lighting state.
  if (snapshot.lighting) filedOnto(build, snapshot.lighting, "lighting", context);
  return { ...build, changedKeys };
}

/** What the records check a file's values against: the slot counts the read
 *  found (and the profile slots), the keyboard's sizes, and what it reports. */
function contextOf({ caps, capacities, state }: LayoutLimits): FileContext {
  return { reports: state.reports, limits: { sizes: { ...capacities.sizes, morseProfiles: capacities.morseProfileCapacity }, caps } };
}

/** Sets a part when it differs; true when it did. */
function set<K extends keyof KeyboardImage>(build: Build, part: K, value: KeyboardImage[K]): boolean {
  if (sameValue(build.image[part], value)) return false;
  build.image = { ...build.image, [part]: value };
  return true;
}

/** The parts a file section holds whose record gives their place in a file
 *  (sync/kinds), each put over what you want as its record says, in the
 *  section's order; a key the file leaves out says nothing. A change several
 *  records report under one word (the effect) is said once. */
function filedOnto(build: Build, values: object, section: FileSection, context: FileContext): void {
  const places = ITEM_RECORDS.flatMap(({ file }) => (file?.section === section ? [file] : [])).sort((a, b) => a.at - b.at);
  const said = new Set<string>();
  for (const place of places) {
    const { image, applied = [], joins, skipped = [] } = place.into(build.image, values as Record<string, unknown>, context);
    build.image = image;
    if (joins && !said.has(joins)) {
      said.add(joins);
      build.applied.push(joins);
    }
    build.applied.push(...applied);
    build.skipped.push(...skipped);
  }
}

/** The parts a record defines (sync/kinds) that a file's `section` holds, by
 *  their file keys. A sized part with more entries than the keyboard has slots
 *  is skipped whole. */
function recordedOnto(build: Build, values: object | undefined, section: "behaviors", limits: FileLimits): void {
  for (const record of WHOLE_ITEMS) {
    const { kind, file } = record;
    if (file?.section !== section) continue;
    const value = (values as Record<string, unknown> | undefined)?.[file.key];
    if (value === undefined) continue;
    const part = partOf(record);
    const list = Array.isArray(value);
    const what = list ? (file.title ?? `${file.noun}s`) : file.noun;
    const slots = limits.sizes[kind] ?? 0;
    const unfit = file.check?.(value as never, limits);
    if (build.image[part] === undefined) build.skipped.push(`${what} (${file.unread ?? "unsupported by this keyboard"})`);
    else if (file.sized && list && value.length > slots) build.skipped.push(`${what} (${value.length}; this keyboard holds ${slots})`);
    else if (unfit) build.skipped.push(`${what} (${unfit})`);
    else if (set(build, part, structuredClone(value) as KeyboardImage[typeof part])) build.applied.push(list ? plural(value.length, file.noun) : file.noun);
  }
}

/** The tables a keymap cell addresses by index. A table too large for the
 *  firmware is skipped whole: a truncated morse table is a keymap full of cells
 *  resolving to the wrong behavior. */
function behaviorsOnto(build: Build, snapshot: RuntimeSnapshot, { caps }: LayoutLimits, context: FileContext): void {
  const { applied, skipped } = build;
  // A document parsed by an older wasm build carries no `behaviors` at all.
  const { morses, combos, forks } = snapshot.behaviors ?? {};

  // The parts a record defines, checked against the slots the keyboard has:
  // the profiles by their place, the parts stored whole by their key.
  filedOnto(build, snapshot.behaviors ?? {}, "behaviors", context);
  recordedOnto(build, snapshot.behaviors, "behaviors", context.limits);

  const table = <T extends "morse" | "combos" | "forks">(kind: T, wanted: KeyboardImage[T] | undefined, capacity: number, noun: string) => {
    if (wanted === undefined) return;
    if (wanted.length > capacity) {
      skipped.push(`${noun} (${wanted.length}; this keyboard holds ${capacity})`);
      return;
    }
    const next = [...build.image[kind]] as unknown[];
    let changed = 0;
    wanted.forEach((value, index) => {
      if (sameValue(next[index], value)) return;
      next[index] = value;
      changed += 1;
    });
    if (changed === 0) return;
    build.image = { ...build.image, [kind]: next };
    applied.push(`${changed} ${noun} slot${changed === 1 ? "" : "s"}`);
  };
  table("morse", morses, caps.max_morses, "morse");
  table("combos", combos, caps.max_combos, "combo");
  table("forks", forks, caps.max_forks, "fork");
}

function pointingOnto(build: Build, snapshot: RuntimeSnapshot, { pointingUnread }: LayoutLimits): void {
  const desired = snapshot.pointing;
  if (desired === undefined) return;
  const live = build.image.pointing;
  if (live === null) {
    build.skipped.push(`pointing configuration (${pointingUnread ?? "unsupported by this keyboard"})`);
    return;
  }
  const request = normalizePointingConfig({ ...structuredClone(desired), revision: live.revision });
  if (pointingConfigsEqual(request, live)) return;
  build.image = { ...build.image, pointing: request };
  build.applied.push("pointing configuration");
}

/** The file's layers over the wanted ones; layers it does not list are left alone. */
function keysOnto(build: Build, snapshot: RuntimeSnapshot): number {
  let changed = 0;
  const layers = build.image.layers.map((cells, layer) => {
    const file = snapshot.layers[layer];
    if (!file) return cells;
    const differing = file.filter((action, offset) => !sameValue(cells[offset], action)).length;
    changed += differing;
    return differing > 0 ? structuredClone(file) : cells;
  });
  build.image = { ...build.image, layers };
  return changed;
}

