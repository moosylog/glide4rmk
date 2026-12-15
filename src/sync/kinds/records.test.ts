import { describe, expect, it } from "vitest";
import { layout, row } from "../../test/image";
import type { LightingSceneCell } from "../../model/wire";
import { ITEM_RECORDS, itemRecordOf, relayered, stepRecordOf } from "./records";
import { WHOLE_ITEMS } from ".";
import { problemWith } from "../../model/schema";
import { glove80Board } from "../../session/mock/glove80";
import { plain36Board } from "../../session/mock/plain36";
import { withTestWorkbench, type TestBoard } from "../../test/harness";

const lit = (layer: number, led_id: number): LightingSceneCell => ({ layer, led_id, effect: { Solid: { color: { r: 9, g: 0, b: 0 } } } });

describe("the records of items named by index", () => {
  it("are one per kind, the whole parts between the items tied to a layer and the tables, and each step written by one record", () => {
    const kinds = ITEM_RECORDS.map(({ kind }) => kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    expect(kinds.slice(0, 6)).toEqual(["key", "encoder", "slot", "layerMetadata", "defaultLayer", "lighting"]);
    expect(kinds.slice(6, -2)).toEqual(WHOLE_ITEMS.map(({ kind }) => kind));
    expect(kinds.slice(-2)).toEqual(["morseProfile", "effectParam"]);
    for (const record of ITEM_RECORDS) for (const step of record.steps) expect(stepRecordOf(step)).toBe(record);
  });

  it("set and give back an item's value, and plan only what differs", () => {
    const from = layout().with({ scenes: [lit(0, 1), lit(1, 2)] }).build();
    for (const record of ITEM_RECORDS) {
      for (const item of record.list(from, from)) {
        const value = record.valueAt(from, item);
        expect(record.valueAt(record.withValue(from, item, value), item), record.key(item)).toEqual(value);
      }
      expect(record.plan(from, from, 1), record.kind).toEqual([]);
    }
    const lights = itemRecordOf("lighting")!;
    const layer1 = { kind: "lighting", layer: 1 } as { kind: string };
    const to = lights.withValue(from, layer1, [lit(1, 3)]);
    expect(lights.plan(from, to, 1)).toEqual([{ phase: "change", step: { kind: "scenes", value: to.scenes } }]);
    // LED 2 lost, LED 3 gained.
    expect(lights.count!(layer1, lights.valueAt(from, layer1), lights.valueAt(to, layer1))).toBe(2);
  });

  it("plan a changed key as its whole row, and nothing for an unchanged row", () => {
    const from = layout().layer("Base", row("A B C D")).build();
    const keys = itemRecordOf("key")!;
    const item = { kind: "key", layer: 0, offset: 1 } as { kind: string };
    const to = keys.withValue(from, item, "Transparent");
    const cols = 2;
    const plan = keys.plan(from, to, cols);
    expect(plan).toEqual([{ phase: "change", step: { kind: "keys", layer: 0, row: 0, actions: to.layers[0].slice(0, cols) } }]);
    expect(keys.stored!(plan[0].step)).toBeGreaterThan(0);
    expect(keys.plan(from, from, cols)).toEqual([]);
  });

  it("move the layer names, the default layer and the layer lights with their layers", () => {
    const image = layout()
      .with({ metadata: [{ occupied: true, name: "Base" }, { occupied: true, name: "Lower" }], defaultLayer: 1, scenes: [lit(1, 4)] })
      .build();
    const moved = relayered(image, { order: [1, 0], mapping: new Map([[0, 1], [1, 0]]) });
    expect(moved.metadata?.map(({ name }) => name)).toEqual(["Lower", "Base"]);
    expect(moved.defaultLayer).toBe(0);
    expect(moved.scenes).toEqual([lit(0, 4)]);
    expect(() => relayered({ ...image, defaultLayer: 0 }, { order: [0], mapping: new Map([[0, 0]]) })).toThrow("still has painted lighting");
  });
});

describe("the file places", () => {
  it("give each key of a section to one record", () => {
    const keys = ITEM_RECORDS.flatMap(({ file }) => (file ? file.keys.map((key) => `${file.section}.${key}`) : []));
    expect(new Set(keys).size).toBe(keys.length);
    // The lighting section is the records' whole.
    expect(keys.filter((key) => key.startsWith("lighting.")).sort()).toEqual(
      ["background", "brightness", "conditional_scenes", "effect_params", "effects", "output_mode", "overlay", "scene_policy", "scenes", "wake_layers"].map((key) => `lighting.${key}`),
    );
  });
});

describe("each record's schema (ADR 0078)", () => {
  const boards: [string, TestBoard][] = [
    ["the plain 36", plain36Board],
    ["the plain fixture", { fixture: "plain" }],
    ["the Glove80", glove80Board],
    ["TailorKey", { fixture: "tailorkey" }],
    ["the Go60 with trackpads", { fixture: "go60-ignition" }],
  ];
  it.each(boards)("fits every item %s holds", async (_name, board) => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ state }) => {
      const image = state().base;
      const misfits = ITEM_RECORDS.flatMap((record) =>
        record.list(image, image).flatMap((item) => {
          const value = record.valueAt(image, item);
          const problem = value === undefined ? null : problemWith(record.schema(item), value, record.key(item));
          return problem ? [`${problem.field} ${problem.problem}`] : [];
        }),
      );
      expect(misfits).toEqual([]);
    });
  });
});
