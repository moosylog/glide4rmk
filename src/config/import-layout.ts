// A layout file over what you want: the image you want after importing it,
// and what that changes or cannot hold, in words. Every part the file
// describes replaces the wanted one; a part it is silent on (`undefined`) is
// left alone, so an older file never clears what it predates. A part this
// keyboard cannot hold is reported as skipped rather than dropped. Pure.

import { sameValue } from "../model/deep-equal";
import { normalizePointingConfig, pointingConfigsEqual } from "../model/pointing";
import { partOf, WHOLE_ITEMS, type FileLimits } from "../sync/kinds";
import { knownImage, patchBetween } from "../sync";
import { ITEM_RECORDS } from "../sync/kinds/records";
import { slot } from "../sync/kinds/slot";
import type { FileContext, FileReports, FileSection } from "../sync/kinds/indexed";
import type { KeyboardImage } from "../sync/image";
import type { ConnectedBundle } from "../session/bundle";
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
  /** Whether the keyboard has the fork's own keys (`keys.extended`). */
  extendedKeys: boolean;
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
  const made = fileOnto(snapshot, want, limits);
  const known = knownImage(made.image, patchBetween(want, made.image), snapshot.cols, limits.extendedKeys);
  if (known.left.length === 0) return made;
  // Put over again with those keys as they were, so that what it reports is what it changed.
  const again = fileOnto(withKeysOf(snapshot, known.value), want, limits);
  return { ...again, skipped: [...again.skipped, ...known.left.map((what) => `${what}: this keyboard does not know it`)] };
}

/** The file with the keys, tap patterns, forks and macros of `image`, as far as it lists them. */
function withKeysOf(snapshot: RuntimeSnapshot, image: KeyboardImage): RuntimeSnapshot {
  const { behaviors } = snapshot;
  const listed = <T,>(own: readonly T[] | undefined, table: readonly unknown[] | undefined) => own && table && (table.slice(0, own.length) as T[]);
  return {
    ...snapshot,
    layers: listed(snapshot.layers, image.layers)!,
    behaviors: behaviors && {
      ...behaviors,
      morses: image.morse.length > 0 ? listed(behaviors.morses, image.morse) : behaviors.morses,
      forks: image.forks.length > 0 ? listed(behaviors.forks, image.forks) : behaviors.forks,
      macros: image.macroOps ? listed(behaviors.macros, image.macroOps) : behaviors.macros,
    },
  };
}

function fileOnto(snapshot: RuntimeSnapshot, want: KeyboardImage, limits: LayoutLimits): ImportedLayout {
  const build: Build = { image: want, applied: [], skipped: [] };
  const context = contextOf(limits);
  behaviorsOnto(build, snapshot, context);
  pointingOnto(build, snapshot, limits);
  // The keys, the layer names and the default layer.
  const changedKeys = filedOnto(build, snapshot, "top", context);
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
 *  section's order (those `which` takes, by their order); a key the file leaves out says
 *  nothing. A change several records report under one word (the effect) is
 *  said once. Gives how many keys changed. */
function filedOnto(build: Build, values: object, section: FileSection, context: FileContext, which: (at: number) => boolean = () => true): number {
  const places = ITEM_RECORDS.flatMap(({ file }) => (file?.section === section && which(file.at) ? [file] : [])).sort((a, b) => a.at - b.at);
  const said = new Set<string>();
  let keys = 0;
  for (const place of places) {
    const { image, applied = [], joins, skipped = [], keys: changed = 0 } = place.into(build.image, values as Record<string, unknown>, context);
    keys += changed;
    build.image = image;
    if (joins && !said.has(joins)) {
      said.add(joins);
      build.applied.push(joins);
    }
    build.applied.push(...applied);
    build.skipped.push(...skipped);
  }
  return keys;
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
    if ((build.image[part] ?? null) === null) build.skipped.push(`${what} (${file.unread ?? "unsupported by this keyboard"})`);
    else if (file.sized && list && value.length > slots) build.skipped.push(`${what} (${value.length}; this keyboard holds ${slots})`);
    else if (unfit) build.skipped.push(`${what} (${unfit})`);
    else if (set(build, part, structuredClone(value) as KeyboardImage[typeof part])) build.applied.push(list ? plural(value.length, file.noun) : file.noun);
  }
}

/** The behaviors section: the profiles, then the parts stored whole, then the
 *  slots of the tables keys address by index, each checked against what the
 *  keyboard holds. */
function behaviorsOnto(build: Build, snapshot: RuntimeSnapshot, context: FileContext): void {
  // A document parsed by an older wasm build carries no `behaviors` at all.
  const section = snapshot.behaviors ?? {};
  filedOnto(build, section, "behaviors", context, (at) => at < slot.file.at);
  recordedOnto(build, snapshot.behaviors, "behaviors", context.limits);
  filedOnto(build, section, "behaviors", context, (at) => at >= slot.file.at);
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


