// What the Guard window can put right by itself (ADR 0128): only what needs no
// guessing, so no fix changes what a key does. All of them are one change. Pure.

import { freeName, labelAt, namesOf, withLabel } from "../model/behavior-labels";
import { emptyCombo } from "../model/slots";
import { about, anyOf, choice, integer, list, literal, object, type Infer } from "../model/schema";
import { profileName, valueOf, withSlot } from "./behavior-slots";
import { freeLayerName } from "./paste-layers";
import { failed, type Operation } from "./types";

const PLACE = integer(0);

const FIX = anyOf(
  object({ fix: about(literal("clear-key"), "A key that points at nothing is set to nothing."), layer: PLACE, offset: PLACE }),
  object({ fix: about(literal("clear-knob"), "A knob direction that points at nothing is set to nothing."), layer: PLACE, id: PLACE, direction: choice(["clockwise", "counter_clockwise"]) }),
  object({ fix: about(literal("drop-combo"), "A combo another one repeats exactly is taken out."), slot: PLACE }),
  object({ fix: about(literal("number-name"), "The second thing of a name gets a number."), kind: choice(["layer", "macros", "morse", "forks", "profiles", "combos"]), slot: PLACE }),
);

export type Fix = Infer<typeof FIX>;

export const fixLayout: Operation<{ fixes: readonly Fix[] }> = {
  name: "fix_layout",
  description: "Puts right what the Guard window found that needs no guessing, as one change.",
  input: object({ fixes: about(list(FIX), "What to put right.") }),
  run(image, { fixes }, facts) {
    let next = image;
    let labels = facts.labels;
    for (const fix of fixes) {
      if (fix.fix === "clear-key") {
        const layers = next.layers.map((cells, layer) => (layer === fix.layer ? cells.map((cell, i) => (i === fix.offset ? ("No" as const) : cell)) : cells));
        next = { ...next, layers };
      } else if (fix.fix === "clear-knob") {
        const encoders = next.encoders.map((cells, layer) =>
          layer === fix.layer ? cells.map((cell, id) => (id === fix.id ? { ...cell, [fix.direction]: "No" as const } : cell)) : cells,
        );
        next = { ...next, encoders };
      } else if (fix.fix === "drop-combo") {
        next = { ...next, combos: next.combos.map((combo, slot) => (slot === fix.slot ? emptyCombo() : combo)) };
        labels = withLabel(labels, "combos", fix.slot, null);
      } else if (fix.kind === "layer") {
        const taken = new Set(next.metadata.filter((slot) => slot.occupied).map((slot) => slot.name));
        const metadata = next.metadata.map((slot, i) => (i === fix.slot ? { ...slot, name: freeLayerName(slot.name, taken) } : slot));
        next = { ...next, metadata };
      } else if (fix.kind === "profiles") {
        const value = valueOf(next, "profiles", fix.slot);
        const others = (next.morseProfiles ?? []).flatMap((entry) => (entry && entry.index !== fix.slot ? [entry.name] : []));
        const renamed = value && withSlot(next, "profiles", fix.slot, value, facts, freeName(profileName(next, fix.slot), others));
        if (!renamed || typeof renamed === "string") return failed(renamed || `There is no profile ${fix.slot}`);
        next = renamed;
      } else {
        const label = labelAt(labels, fix.kind, fix.slot);
        if (!label) continue;
        const others = namesOf(withLabel(labels, fix.kind, fix.slot, null), fix.kind);
        labels = withLabel(labels, fix.kind, fix.slot, { ...label, name: freeName(label.name, others) });
      }
    }
    return { ok: true, image: next, ...(labels !== facts.labels ? { labels } : {}) };
  },
};
