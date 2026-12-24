import { describe, expect, it } from "vitest";
import { slotRef } from "../../domain";
import { askRequest, type GuardNames } from "./words";

const names: GuardNames = { cols: 2, layerName: (layer) => `Layer ${layer}`, keyName: (row, col) => `key ${row},${col}`, keysOn: () => 3 };

describe("what Guard asks before a removal", () => {
  it("leads with what goes and how many places use it", () => {
    const request = askRequest([{ rule: "emptied-in-use", tier: "ask", subject: slotRef("macro", 1), places: [{ kind: "cell", layer: 0, offset: 1 }] }], names);
    expect(request).toMatchObject({
      guard: true,
      title: "This removes Macro 1, still used in 1 place",
      body: "Those places then do nothing. You can undo this afterwards.",
      details: ["Macro 1: used by Layer 0 · key 0,1"],
    });
  });
});
