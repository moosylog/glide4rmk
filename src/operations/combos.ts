// Combos: several slots set as one change, so a combo stored once per layer
// changes, moves or goes on every layer together (ADR 0019), and a combo's
// name, which RMK does not store: a label on the slot its card shows, gone
// with the slot (ADR 0048). Pure.

import { comboIsEmpty } from "../model/combos";
import { freeName, labelAt, namesOf, withLabel, type BehaviorLabels } from "../model/behavior-labels";
import { COMBO } from "../model/item-schemas";
import { about, integer, list, object, optional, text, type Infer } from "../model/schema";
import { failed, type Operation } from "./types";

const COMBO_SET = object({
  slot: about(integer(0), "The combo's slot."),
  combo: COMBO,
  name: optional(about(text(), "Its name, given back with it (an Undo of a delete); left out keeps the slot's.")),
});
export type ComboSet = Infer<typeof COMBO_SET>;

export const setCombos: Operation<{ combos: readonly ComboSet[] }> = {
  name: "set_combos",
  description: "Sets combo slots, as one change: a combo on several layers, or removing one (an empty combo, which forgets its name).",
  input: object({ combos: about(list(COMBO_SET), "The slots to set, each with its combo.") }),
  run(image, { combos }, facts) {
    const next = [...image.combos];
    let labels = facts.labels;
    for (const { slot, combo, name } of combos) {
      if (slot >= next.length) return failed(`There is no combo ${slot}`);
      next[slot] = combo;
      if (comboIsEmpty(combo) && labelAt(labels, "combos", slot)) labels = withLabel(labels, "combos", slot, null);
      else if (name !== undefined && !comboIsEmpty(combo)) labels = withLabel(labels, "combos", slot, { name, description: "" });
    }
    return { ok: true, image: { ...image, combos: next }, ...(labels !== facts.labels ? { labels } : {}) };
  },
};

export const renameCombo: Operation<{ slot: number; name: string }> = {
  name: "rename_combo",
  description: "Gives a combo a name, unique among combos; an empty name shows it as C and its slot. The keyboard stores no name: it is kept with the layout.",
  input: object({
    slot: about(integer(0), "The combo's slot (the one its card shows, for a combo on several layers)."),
    name: about(text(), "Its name; empty for none."),
  }),
  run(image, { slot, name }, facts) {
    const combo = image.combos[slot];
    if (!combo || comboIsEmpty(combo)) return failed(`There is no combo C${slot}`);
    const wanted = name.trim();
    const own = (labelAt(facts.labels, "combos", slot)?.name ?? "").toLowerCase();
    const others = namesOf(facts.labels, "combos").filter((taken) => taken.toLowerCase() !== own);
    if (wanted && others.some((taken) => taken.toLowerCase() === wanted.toLowerCase())) return failed(`Another combo is called ${wanted}`);
    return { ok: true, image, labels: withLabel(facts.labels, "combos", slot, { name: wanted, description: "" }) };
  },
};

/** The labels with a pasted combo named as its clip calls it, made free among
 *  combos; a made-up title (C3) is no name. */
export function withPastedName(labels: BehaviorLabels, slot: number, name: string | undefined): BehaviorLabels {
  const wanted = name?.trim() ?? "";
  if (!wanted) return labels;
  return withLabel(labels, "combos", slot, { name: freeName(wanted, namesOf(labels, "combos")), description: "" });
}
