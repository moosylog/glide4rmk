// A key: one cell of one layer, row-major. The firmware stores a row whole,
// so a change is written as every cell of each row that holds a changed key
// (ADR 0012): a run of keys by whole row is the key's plan.

import { sameValue } from "../../model/deep-equal";
import type { KeyAction } from "../../model/wire";
import { keymapSegments } from "../../session/flash-writes";
import type { KeyboardImage } from "../image";
import { replaced, type ItemRecord } from "./indexed";
import { remapKeyAction } from "./layer-remap";
import { KEY_ACTION } from "../../model/action-catalog";

export type KeyItem = { kind: "key"; layer: number; offset: number };
/** Every cell of one row of one layer: the firmware stores a row whole. */
export type KeyStep = { kind: "keys"; layer: number; row: number; actions: KeyAction[] };

/** The rows of `to`, `cols` cells each, that hold a cell differing from `from`. */
function changedRows<T>(from: readonly T[], to: readonly T[], cols: number): { row: number; values: T[] }[] {
  const rows: { row: number; values: T[] }[] = [];
  for (let start = 0; start < to.length; start += cols) {
    const values = to.slice(start, start + cols);
    if (values.some((value, col) => !sameValue(from[start + col], value))) rows.push({ row: start / cols, values });
  }
  return rows;
}

export const key = {
  kind: "key",
  description: "Each key on each layer: what it does when pressed.",
  schema: () => KEY_ACTION,
  key: ({ layer, offset }) => `key:${layer}:${offset}`,
  list: (_from, to) => to.layers.flatMap((cells, layer) => cells.map((_, offset) => ({ kind: "key" as const, layer, offset }))),
  valueAt: (image, { layer, offset }) => image.layers[layer]?.[offset],
  withValue: (image, { layer, offset }, value) => ({
    ...image,
    layers: replaced(image.layers, layer, replaced(image.layers[layer] ?? [], offset, value as KeyAction)),
  }),
  plan(from, to, cols) {
    if (from.layers.length !== to.layers.length) {
      throw new Error(`the layouts have ${from.layers.length} and ${to.layers.length} layers; a keyboard's layer count is fixed`);
    }
    if (!(cols > 0) || to.layers.some((cells) => cells.length % cols !== 0)) {
      throw new Error(`the layout does not divide into rows of ${cols} keys`);
    }
    return to.layers.flatMap((cells, layer) =>
      changedRows(from.layers[layer] ?? [], cells, cols).map(({ row, values }) => ({ phase: "change" as const, step: { kind: "keys" as const, layer, row, actions: values } })),
    );
  },
  steps: ["keys"],
  write: (session, { layer, row, actions }) => session.keymap.setRows(layer, row, actions),
  words: ({ layer, row }) => `Layer ${layer + 1}'s row ${row + 1}`,
  // A row is stored in segments.
  stored: ({ actions }) => keymapSegments(0, actions.length, actions.length),
  // A key is mapped by what it holds; the keys of a layer that moves go with it.
  remapValue: (value, mapping) => remapKeyAction(value as KeyAction, mapping, "key"),
  relayer: (image: KeyboardImage, { order, mapping }) => {
    const keyCount = image.layers[0]?.length ?? 0;
    return {
      layers: image.layers.map((_, destination) => {
        const source = order[destination];
        if (source === undefined) return Array.from({ length: keyCount }, () => "Transparent" as KeyAction);
        return image.layers[source].map((action, offset) => remapKeyAction(action, mapping, `layer ${source} key ${offset}`));
      }),
    };
  },
  review: ({ layer }) => ({ area: "keys", layer }),
  file: {
    section: "top",
    keys: ["layers"],
    at: 0,
    name: "the keys",
    itemized: true,
    out: (image) => ({ layers: image.layers }),
    // The file's layers over the wanted ones; layers it does not list are left alone.
    into(image, { layers: file }) {
      const wanted = (file as KeyAction[][] | undefined) ?? [];
      let changed = 0;
      const layers = image.layers.map((cells, layer) => {
        const cellsInFile = wanted[layer];
        if (!cellsInFile) return cells;
        const differing = cellsInFile.filter((action, offset) => !sameValue(cells[offset], action)).length;
        changed += differing;
        return differing > 0 ? structuredClone(cellsInFile) : cells;
      });
      return { image: { ...image, layers }, keys: changed };
    },
  },
} satisfies ItemRecord<KeyItem, KeyStep>;
