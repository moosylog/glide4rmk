// The macro region: every macro's steps, stored and written as one item.

import type { Action, MacroOp } from "../../model/wire";
import { mapLayer, type LayerMapping } from "../../model/layer-mapping";
import { sameValue } from "../../model/deep-equal";
import { macroTableSize } from "../../model/macros";
import { mapActionLayers } from "../../domain";
import type { WholeItem } from "./types";
import { MACRO_OP } from "../../model/item-schemas";
import { about, list } from "../../model/schema";

/** An action with every layer it names moved. */
const moved = (action: Action, mapping: LayerMapping, path: string): Action =>
  structuredClone(mapActionLayers(action, (layer) => mapLayer(layer, mapping, path)));

export const macros = {
  kind: "macros",
  part: "macroOps",
  description: "The macros: for each slot, the steps it taps, presses, releases or waits for.",
  schema: about(list(list(MACRO_OP)), "Each macro slot's steps; no steps is an empty slot."),
  capability: "behaviors.macros",
  read: {
    label: "macros",
    optional: false,
    // A keyboard without macro space holds an empty region.
    run: async (session, caps) => ({ value: (await caps()).macro_space_size > 0 ? await session.macros.read() : [] }),
    empty: [],
    unread: undefined,
  },
  write: (session, value) => session.macros.write(value),
  phase: "create",
  // Only a region that just drops macros from its end goes after the keys (they
  // stop running those first); one that grows or reworks a macro it keeps goes
  // before them, so no key already rewritten runs a macro that is not there yet.
  phaseOf: (from, to) => (to.length < from.length && sameValue(from.slice(0, to.length), to) ? "remove" : "create"),
  // A step taps, presses or releases an action, which may be a layer's.
  remapLayers: (region, mapping): MacroOp[][] =>
    region.map((ops, index) =>
      ops.map((op, step) => {
        const path = `macro ${index} step ${step}`;
        if (typeof op === "string") return op;
        if ("Tap" in op) return { Tap: moved(op.Tap, mapping, path) };
        if ("Press" in op) return { Press: moved(op.Press, mapping, path) };
        if ("Release" in op) return { Release: moved(op.Release, mapping, path) };
        return structuredClone(op);
      }),
    ),
  review: "macros",
  file: {
    section: "behaviors",
    key: "macros",
    noun: "macro slot",
    title: "macros",
    name: "the macros",
    unread: "not read from this keyboard",
    moergoJson: true,
    check(region, { caps }) {
      const size = macroTableSize(region, caps.max_macros);
      return region.length > caps.max_macros || size > caps.macro_space_size ? `${size} B; this keyboard holds ${caps.macro_space_size} B` : null;
    },
  },
} satisfies WholeItem<"macroOps", "macros">;
