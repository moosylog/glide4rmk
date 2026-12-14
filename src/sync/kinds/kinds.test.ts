import { describe, expect, it } from "vitest";
import { layout } from "../../test/image";
import { isWhole, recordOf, remapWholeItems, WHOLE_ITEMS } from ".";
import { READ_PARTS } from "../read";
import type { AutoMouseLayerConfig } from "../../model/wire";

describe("the item records", () => {
  it("are one per kind, each with its read's words", () => {
    const kinds = WHOLE_ITEMS.map((item) => item.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
    for (const kind of kinds) expect(READ_PARTS[kind].label).toBe(recordOf(kind).read.label);
  });

  it("tell a record-defined item from the rest", () => {
    expect(isWhole({ kind: "autoMouseLayers" })).toBe(true);
    expect(isWhole({ kind: "defaultLayer" })).toBe(false);
  });

  it("rewrite only their own parts' layers, and give back nothing else", () => {
    const config: AutoMouseLayerConfig = { device_id: undefined, target_layer: 2, timeout_ms: 500, threshold: 1, deactivate_on_key: false, extra_mouse_keys: [], reset_timeout_on_key: false };
    const image = layout().with({ autoMouseLayers: [config] }).build();
    const moved = remapWholeItems(image, new Map([[0, 0], [1, 1], [2, 1]]));
    // Only the parts the image holds: it has no behavior timing or hold-trigger keys.
    expect(Object.keys(moved)).toEqual(WHOLE_ITEMS.map((item) => item.kind).filter((kind) => image[kind] !== undefined));
    expect(moved.autoMouseLayers[0].target_layer).toBe(1);
    expect(image.autoMouseLayers[0].target_layer).toBe(2);
    expect(() => remapWholeItems(image, new Map([[0, 0]]))).toThrow("auto-mouse layer refers to deleted layer 2");
  });
});
