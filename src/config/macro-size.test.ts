// A macro's size worked out without the file converter (model/macro-size.ts,
// todo 77) is the converter's own, for every action a macro step can send:
// every value of every enum and the edges of every number the action schema
// names, and macros on both sides of a two-byte length.

import { describe, expect, it } from "vitest";
import { ACTION } from "../model/action-catalog";
import { macroStorageSize } from "../model/macro-size";
import { present, type JsonSchema } from "../model/schema";
import type { Action, MacroOp } from "../model/wire";
import { macro_storage_size } from "../vendor/moergo-config-wasm/moergo_config_wasm";

const NUMBERS = [0, 1, 127, 128, 255, 16383, 16384, 65535];

/** The converter's size, or null for a value its types refuse (a layer past 255). */
function converterSize(ops: MacroOp[]): number | null {
  try {
    return macro_storage_size(ops);
  } catch {
    return null;
  }
}

/** Values a schema accepts: every enum value and number edge, each field varied in turn. */
function samples(schema: JsonSchema, defs: Readonly<Record<string, JsonSchema>>): unknown[] {
  if (schema.$ref) return samples(defs[schema.$ref.replace("#/$defs/", "")], defs);
  if (schema.enum) return [...schema.enum];
  if (schema.const !== undefined) return [schema.const];
  if (schema.anyOf) return schema.anyOf.flatMap((each) => samples(each, defs));
  if (schema.type === "boolean") return [false, true];
  if (schema.type === "integer") return NUMBERS.filter((n) => n >= (schema.minimum ?? 0) && n <= (schema.maximum ?? Infinity));
  if (schema.prefixItems) return varied(schema.prefixItems.map((each) => samples(each, defs))).map((values) => values);
  if (schema.type === "object") {
    const names = Object.keys(schema.properties ?? {});
    return varied(names.map((name) => samples(schema.properties![name], defs))).map((values) => Object.fromEntries(names.map((name, i) => [name, values[i]])));
  }
  throw new Error(`no samples for ${JSON.stringify(schema)}`);
}

/** Each slot's every value, the other slots at their first. */
function varied(choices: unknown[][]): unknown[][] {
  const first = choices.map((each) => each[0]);
  return choices.flatMap((each, slot) => each.map((value) => first.map((base, i) => (i === slot ? value : base))));
}

describe("a macro's size without the file converter (todo 77)", () => {
  const { $defs = {}, ...action } = present(ACTION);
  const actions = samples(action, $defs) as Action[];

  it("is the converter's for every action a step sends", () => {
    expect(actions.filter((each) => converterSize([{ Tap: each }]) !== null).length).toBeGreaterThan(400);
    const wrong = actions.flatMap((each) =>
      (["Tap", "Press", "Release"] as const).flatMap((kind) => {
        const ops = [{ [kind]: each } as MacroOp];
        const theirs = converterSize(ops);
        const ours = macroStorageSize(ops);
        return theirs === null || ours === theirs ? [] : [`${JSON.stringify(ops)}: ${ours}, converter ${theirs}`];
      }),
    );
    expect(wrong).toEqual([]);
  });

  it("is the converter's for delays, characters, a pause, and lengths either side of 128 bytes", () => {
    const steps: MacroOp[] = [...NUMBERS.map((ms) => ({ Delay: ms })), { Char: 65 }, "PauseForRelease"];
    for (const op of steps) expect(macroStorageSize([op]), JSON.stringify(op)).toBe(macro_storage_size([op]));
    for (const count of [0, 1, 62, 63, 64, 65, 200]) {
      const ops = Array.from({ length: count }, (_, i): MacroOp => ({ Char: 33 + (i % 90) }));
      expect(macroStorageSize(ops), `${count} characters`).toBe(macro_storage_size(ops));
    }
  });
});
