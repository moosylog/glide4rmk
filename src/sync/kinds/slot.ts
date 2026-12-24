// A slot of one of the tables a keymap cell addresses by index: a combo, a
// tap pattern (morse) or a fork. One item per slot; an empty slot is a value.

import { sameValue } from "../../model/deep-equal";
import { comboIsEmpty } from "../../model/combos";
import { forkIsEmpty, morseIsEmpty } from "../../model/slots";
import type { ComboDefinition, Fork, Morse } from "../../model/wire";
import type { SlotTable } from "../image";
import { replaced, type ItemRecord } from "./indexed";
import { remapCombo, remapFork, remapMorse } from "./layer-remap";
import { COMBO, FORK, MORSE } from "../../model/item-schemas";

const SLOT_SCHEMAS = { combos: COMBO, morse: MORSE, forks: FORK };

export type SlotItem = { kind: "slot"; table: SlotTable; index: number };
export type SlotStep =
  | { kind: "slot"; table: "combos"; index: number; value: ComboDefinition }
  | { kind: "slot"; table: "morse"; index: number; value: Morse }
  | { kind: "slot"; table: "forks"; index: number; value: Fork };

const TABLES = ["combos", "morse", "forks"] as const;

const EMPTY: { [T in SlotTable]: (value: never) => boolean } = {
  combos: comboIsEmpty as (value: never) => boolean,
  morse: morseIsEmpty as (value: never) => boolean,
  forks: forkIsEmpty as (value: never) => boolean,
};

/** A slot's value with every layer it names moved. */
function remapSlot(table: SlotTable, value: unknown, mapping: Parameters<typeof remapFork>[1], index: number): unknown {
  if (table === "combos") return remapCombo(value as ComboDefinition, mapping, index);
  if (table === "morse") return remapMorse(value as Morse, mapping, index);
  return remapFork(value as Fork, mapping, index);
}

/** Each table's file key, what one slot is called, and the keyboard's slot count for it. */
const FILE = [
  { table: "morse", key: "morses", noun: "morse", limit: "max_morses" },
  { table: "combos", key: "combos", noun: "combo", limit: "max_combos" },
  { table: "forks", key: "forks", noun: "fork", limit: "max_forks" },
] as const;

export const slot = {
  kind: "slot",
  description: "The combos, tap patterns and forks, by slot: what keys point to by number.",
  schema: ({ table }: SlotItem) => SLOT_SCHEMAS[table],
  key: ({ table, index }) => `slot:${table}:${index}`,
  list: (_from, to) => TABLES.flatMap((table) => to[table].map((_, index) => ({ kind: "slot" as const, table, index }))),
  valueAt: (image, { table, index }) => image[table][index],
  withValue: (image, { table, index }, value) => ({ ...image, [table]: replaced(image[table] as unknown[], index, value) }),
  // A slot that gets a value is created before the keys that use it; one emptied goes last.
  // A table that was not read is not compared, so never written.
  plan: (from, to) =>
    TABLES.filter((table) => from[table].length > 0).flatMap((table) =>
      (to[table] as unknown[]).flatMap((value, index) =>
        sameValue(from[table][index], value)
          ? []
          : [{ phase: EMPTY[table](value as never) ? ("remove" as const) : ("create" as const), step: { kind: "slot", table, index, value } as SlotStep }],
      ),
    ),
  steps: ["slot"],
  write: (session, step) => {
    if (step.table === "combos") return session.combos.set(step.index, step.value);
    if (step.table === "morse") return session.morse.set(step.index, step.value);
    return session.forks.set(step.index, step.value);
  },
  remapValue: (value, mapping, { table, index }) => remapSlot(table, value, mapping, index),
  relayer: (image, { mapping }) => ({
    combos: image.combos.map((value, index) => remapCombo(value, mapping, index)),
    morse: image.morse.map((value, index) => remapMorse(value, mapping, index)),
    forks: image.forks.map((value, index) => remapFork(value, mapping, index)),
  }),
  review: ({ table }) => ({ area: table }),
  file: {
    section: "behaviors",
    keys: FILE.map(({ key }) => key),
    at: 2,
    name: "the combos, tap patterns and forks",
    // A combo table that was not read says nothing, not that there are no combos.
    out: (image) => ({ morses: image.morse, combos: image.combos.length > 0 ? image.combos : undefined, forks: image.forks }),
    // A table too large for the firmware is skipped whole: a truncated morse
    // table is a keymap full of cells resolving to the wrong behavior.
    into(image, section, { limits: { caps } }) {
      const applied: string[] = [];
      const skipped: string[] = [];
      let next = image;
      for (const { table, key, noun, limit } of FILE) {
        const wanted = section[key] as unknown[] | undefined;
        if (wanted === undefined) continue;
        if (next[table].length === 0 && wanted.length > 0) {
          skipped.push(`${noun}s (unsupported by this keyboard)`);
          continue;
        }
        if (wanted.length > caps[limit]) {
          skipped.push(`${noun} (${wanted.length}; this keyboard holds ${caps[limit]})`);
          continue;
        }
        const values = [...next[table]] as unknown[];
        let changed = 0;
        wanted.forEach((value, index) => {
          if (sameValue(values[index], value)) return;
          values[index] = value;
          changed += 1;
        });
        if (changed === 0) continue;
        next = { ...next, [table]: values };
        applied.push(`${changed} ${noun} slot${changed === 1 ? "" : "s"}`);
      }
      return { image: next, applied, skipped };
    },
  },
} satisfies ItemRecord<SlotItem, SlotStep>;
