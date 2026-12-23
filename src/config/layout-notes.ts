// The layout's notes: what a layout keeps beside its keys that the keyboard
// does not store. Each is declared once, here: its field in `LayoutNotes` and
// its entry in `LAYOUT_NOTES`. The open workbench, Undo, what is kept in the
// browser, Open and Save all go through the entries.

import { labelsFromText, labelsToText, noLabels, type BehaviorLabels } from "../model/behavior-labels";
import { readModules, writeModules } from "../model/boards/add-ons";
import { readMarkedGroups, writeMarkedGroups, type MarkedKeyGroups } from "../model/boards/marked-groups";
import {
  followLayers,
  noDecorations,
  noShelved,
  readDecorations,
  readShelved,
  writeDecorations,
  writeShelved,
  type Decorations,
  type ShelvedDecorations,
} from "../model/decorations";
import { modulesFromFile, withModules } from "./add-ons";
import { labelsFromToml, withTomlLabels } from "./behavior-labels";
import { decorationsFromFile, withDecorations } from "./decorations";
import type { ConfigFormat } from "./document";
import { keyGroupsFromFile, withKeyGroups } from "./key-groups";

export interface LayoutNotes {
  /** Behavior and combo names and descriptions (ADR 0020, 0048). */
  labels: BehaviorLabels;
  /** The add-on modules the layout turns on (ADR 0028). */
  modules: readonly string[];
  /** The key groups the person marked (ADR 0057). */
  keyGroups: MarkedKeyGroups;
  /** The keys' colors, labels and pictures (ADR 0094). */
  decorations: Decorations;
  /** Those of layers the draft deleted, until the keyboard no longer has them (ADR 0118). No file holds them. */
  shelvedDecorations: ShelvedDecorations;
}

export type NoteName = keyof LayoutNotes;

interface Note<T> {
  /** The key it is kept under in the browser, before the keyboard's serial. Never rename one. */
  storageKey: string;
  empty: () => T;
  /** Kept in the browser as text, and read back (nothing kept: empty). */
  read: (text: string | null) => T;
  write: (value: T) => string;
  /** What a layout file says; undefined where its format cannot hold this note. */
  fromFile: (text: string, format: ConfigFormat) => T | undefined;
  /** The rendered file with the note in it. */
  toFile: (text: string, format: ConfigFormat, value: T) => string;
  /** For a note kept per key: the value after layers move (`order`: destination → source slot). */
  followLayers?: (value: T, order: readonly number[]) => T;
}

/** In the order Save writes them into a file. */
export const LAYOUT_NOTES: { [K in NoteName]: Note<LayoutNotes[K]> } = {
  labels: {
    storageKey: "rynk:behavior-labels",
    empty: noLabels,
    read: labelsFromText,
    write: labelsToText,
    fromFile: (text, format) => (format === "toml" ? labelsFromToml(text) : undefined),
    toFile: (text, format, labels) => (format === "toml" ? withTomlLabels(text, labels) : text),
  },
  modules: {
    storageKey: "rynk:layout-modules",
    empty: () => [],
    read: readModules,
    write: writeModules,
    fromFile: modulesFromFile,
    toFile: withModules,
  },
  keyGroups: {
    storageKey: "rynk:layout-key-groups",
    empty: () => ({}),
    read: readMarkedGroups,
    write: writeMarkedGroups,
    fromFile: keyGroupsFromFile,
    toFile: withKeyGroups,
  },
  decorations: {
    storageKey: "rynk:layout-decorations",
    empty: () => noDecorations,
    read: readDecorations,
    write: writeDecorations,
    fromFile: decorationsFromFile,
    toFile: withDecorations,
    followLayers,
  },
  shelvedDecorations: {
    storageKey: "rynk:layout-shelved-decorations",
    empty: () => noShelved,
    read: readShelved,
    write: writeShelved,
    fromFile: () => undefined,
    toFile: (text) => text,
  },
};

export const NOTE_NAMES = Object.keys(LAYOUT_NOTES) as NoteName[];

/** The notes named in `names`, each as `of` gives it. */
const notesBy = (names: readonly NoteName[], of: <K extends NoteName>(name: K) => LayoutNotes[K] | undefined): Partial<LayoutNotes> =>
  Object.fromEntries(names.map((name) => [name, of(name)]));

export const emptyNotes = (): LayoutNotes => notesBy(NOTE_NAMES, (name) => LAYOUT_NOTES[name].empty()) as LayoutNotes;

/** What a layout file says of each note. */
export const notesFromFile = (text: string, format: ConfigFormat): Partial<LayoutNotes> =>
  notesBy(NOTE_NAMES, (name) => LAYOUT_NOTES[name].fromFile(text, format));

/** The rendered file with every note in it. */
export function withNotesInFile(text: string, format: ConfigFormat, notes: LayoutNotes): string {
  const add = <K extends NoteName>(file: string, name: K) => LAYOUT_NOTES[name].toFile(file, format, notes[name]);
  return NOTE_NAMES.reduce<string>((file, name) => add(file, name), text);
}

/** The notes kept per key, moved with their layers (`order`: destination → source slot). */
export function notesFollowing(notes: LayoutNotes, order: readonly number[]): Partial<LayoutNotes> {
  return notesBy(
    NOTE_NAMES.filter((name) => LAYOUT_NOTES[name].followLayers),
    (name) => LAYOUT_NOTES[name].followLayers!(notes[name], order),
  );
}

/** The notes `from` has a value for, and only the notes. */
export const notesIn = (from: Partial<LayoutNotes>): Partial<LayoutNotes> =>
  notesBy(
    NOTE_NAMES.filter((name) => from[name] !== undefined),
    (name) => from[name],
  );
