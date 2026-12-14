import { describe, expect, it } from "vitest";
import { layout } from "../../test/image";
import type { LightingSceneCell } from "../../model/wire";
import { ITEM_RECORDS, itemRecordOf, relayered, stepRecordOf } from "./records";
import { WHOLE_ITEMS } from ".";

const lit = (layer: number, led_id: number): LightingSceneCell => ({ layer, led_id, effect: { Solid: { color: { r: 9, g: 0, b: 0 } } } });

describe("the records of items named by index", () => {
  it("are one per kind, the whole parts after them, and each step written by one record", () => {
    const kinds = ITEM_RECORDS.map(({ kind }) => kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    expect(kinds.slice(0, 3)).toEqual(["layerMetadata", "defaultLayer", "lighting"]);
    expect(kinds.slice(3)).toEqual(WHOLE_ITEMS.map(({ kind }) => kind));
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
