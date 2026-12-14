// The rule table: lights a condition turns on (a lock key, the battery, a
// layer), tried in order. Its file form is the lighting section's conditional
// scenes, converted from the file's own wire form, so it has no `file`.

import { mapLayer } from "../../model/layer-mapping";
import { changedRuleLeds } from "../../model/lighting/rules";
import type { RuntimeLightingRule } from "../../session/types";
import type { WholeItem } from "./types";

export const rules = {
  kind: "rules",
  part: "runtimeConditionalScenes",
  description: "The lighting rules: lights a condition turns on, such as a lock key, the battery or a layer, tried in order.",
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
} satisfies WholeItem<"runtimeConditionalScenes", "rules">;
