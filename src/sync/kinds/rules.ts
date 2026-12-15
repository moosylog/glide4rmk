// The rule table: lights a condition turns on (a lock key, the battery, a
// layer), tried in order. Its file form is the lighting section's conditional
// scenes, in the file's own wire form.

import { mapLayer } from "../../model/layer-mapping";
import { changedRuleLeds } from "../../model/lighting/rules";
import { ruleFromWire, ruleToWire } from "../../session/lighting-rules";
import type { RuntimeLightingRule } from "../../session/types";
import { plural, withPart } from "./indexed";
import type { WholeItem } from "./types";
import { RULE } from "../../model/item-schemas";
import { list } from "../../model/schema";

export const rules = {
  kind: "rules",
  part: "runtimeConditionalScenes",
  description: "The lighting rules: lights a condition turns on, such as a lock key, the battery or a layer, tried in order.",
  schema: list(RULE),
  capability: "lighting.rules",
  read: {
    label: "conditional lighting scenes",
    optional: false,
    run: async (session) => ({ value: await session.lighting.conditionalScenes.read() }),
    empty: [],
  },
  write: (session, value) => session.lighting.conditionalScenes.replace(value).then(() => undefined),
  words: (value) => `The lighting rules (${value.length})`,
  phase: "change",
  remapLayers: (table, mapping): RuntimeLightingRule[] =>
    table.map((rule, index) => {
      const condition = rule.cell.conditions.layer;
      return {
        ...structuredClone(rule),
        cell: {
          ...structuredClone(rule.cell),
          conditions: {
            ...structuredClone(rule.cell.conditions),
            layer: condition === undefined ? undefined : { ...condition, layer: mapLayer(condition.layer, mapping, `runtime lighting condition ${index}`) },
          },
        },
      };
    }),
  review: "lightRules",
  // Counted by the LEDs whose rules change.
  count: (before, after) => changedRuleLeds(after ?? [], before ?? []).size,
  place: {
    section: "lighting",
    keys: ["conditional_scenes"],
    at: 5,
    name: "the lighting rules",
    // Every rule, even none: a file naming rules conflicts with a keyboard
    // that has no rule table, and not with an empty one.
    out: (image) => ({ conditional_scenes: image.runtimeConditionalScenes.map(ruleToWire) }),
    into(image, { conditional_scenes: wire }) {
      const table = (wire as Parameters<typeof ruleFromWire>[0][] | undefined)?.map(ruleFromWire);
      const next = table === undefined ? null : withPart(image, "runtimeConditionalScenes", table);
      return next ? { image: next, applied: [plural(table!.length, "conditional rule")] } : { image };
    },
  },
} satisfies WholeItem<"runtimeConditionalScenes", "rules">;
