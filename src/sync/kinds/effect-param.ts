// An effect's parameter: one item per parameter of each effect whose
// parameters were read, in the firmware's order. Compared only where both
// images hold that effect's parameters.

import type { KeyboardImage } from "../image";
import { plural, replaced, type ItemRecord } from "./indexed";
import { about, integer } from "../../model/schema";

export type EffectParamItem = { kind: "effectParam"; effect: number; index: number };
export type EffectParamStep = { kind: "effectParam"; effect: number; index: number; value: number };
type ParamWrite = Pick<EffectParamStep, "effect" | "index" | "value">;

/** The parameters of the effects both images hold, by effect, as `to` holds them. */
const shared = (from: KeyboardImage, to: KeyboardImage) =>
  Object.entries(to.effectParams ?? {}).flatMap(([key, values]) => {
    const effect = Number(key);
    const before = from.effectParams?.[effect];
    return before ? [{ effect, before, values }] : [];
  });

export const effectParam = {
  kind: "effectParam",
  description: "Each lighting effect's settings (its speed, size, colours …), by effect and position.",
  schema: () => about(integer(0), "One of the effect's parameter values, in the firmware's order."),
  capability: "lighting.extension",
  key: ({ effect, index }) => `effectParam:${effect}:${index}`,
  list: (from, to) => shared(from, to).flatMap(({ effect, values }) => values.map((_, index) => ({ kind: "effectParam", effect, index }))),
  valueAt: (image, { effect, index }) => image.effectParams?.[effect]?.[index],
  withValue: (image, { effect, index }, value) => {
    const params = image.effectParams ?? {};
    return { ...image, effectParams: { ...params, [effect]: replaced(params[effect] ?? [], index, value as number) } };
  },
  plan: (from, to) =>
    shared(from, to).flatMap(({ effect, before, values }) =>
      values.flatMap((value, index) => (before[index] === value ? [] : [{ phase: "change", step: { kind: "effectParam", effect, index, value } }])),
    ),
  steps: ["effectParam"],
  write: async (session, { effect, index, value }) => {
    await session.lighting.setExtensionParam(effect, index, value);
  },
  review: () => ({ area: "lightingControls" }),
  file: {
    section: "lighting",
    keys: ["effect_params"],
    at: 8,
    name: "the effect settings",
    order: (writes: readonly ParamWrite[]) => [...writes].sort((a, b) => a.effect - b.effect || a.index - b.index),
    out: (image, { lighting: { params } }) => ({
      effect_params: Object.entries(params).flatMap(([key, items]) => {
        const effect = Number(key);
        return items.flatMap((param, index) => {
          const value = image.effectParams?.[effect]?.[index] ?? param.value;
          return value === param.default ? [] : [{ effect, index, value }];
        });
      }),
    }),
    // Only with the effect the file sets, on a keyboard that runs effects.
    into(image, { effects, effect_params: writes }) {
      if (!effects || image.extension === undefined) return { image };
      const skipped: string[] = [];
      let next = image;
      let params = 0;
      for (const { effect, index, value } of (writes as ParamWrite[] | undefined) ?? []) {
        const values = next.effectParams?.[effect];
        if (values?.[index] === undefined) {
          skipped.push(`effect ${effect} parameter ${index} (this keyboard has no such parameter)`);
          continue;
        }
        if (values[index] === value) continue;
        next = { ...next, effectParams: { ...next.effectParams, [effect]: values.map((old, i) => (i === index ? value : old)) } };
        params += 1;
      }
      return params > 0 ? { image: next, skipped, joins: "effect", applied: [plural(params, "effect parameter")] } : { image: next, skipped };
    },
  },
} satisfies ItemRecord<EffectParamItem, EffectParamStep>;
