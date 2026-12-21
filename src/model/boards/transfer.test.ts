import { describe, expect, it } from "vitest";
import { canTransferBetween, thumbTransferMap, transferPosition } from "./transfer";

describe("Glove80 and Go60 key transfer", () => {
  it("reports which board pairs can transfer keys and maps positions and thumbs both ways", () => {
    expect(canTransferBetween("glove80", "go60")).toBe(true);
    expect(canTransferBetween("go60", "glove80")).toBe(true);
    expect(canTransferBetween("glove80", "glove80")).toBe(true);
    expect(canTransferBetween(null, null)).toBe(true);
    expect(canTransferBetween("glove80", null)).toBe(false);
    expect(canTransferBetween(null, "go60")).toBe(false);

    expect(transferPosition("glove80", "go60", { row: 3, col: 1 })).toEqual({ row: 2, col: 1 });
    expect(transferPosition("glove80", "go60", { row: 3, col: 6 })).toEqual({ row: 0, col: 6 });
    expect(transferPosition("glove80", "go60", { row: 0, col: 0 })).toBeUndefined();
    expect(transferPosition("glove80", "go60", { row: 0, col: 6 })).toBeUndefined();
    expect(transferPosition("go60", "glove80", { row: 0, col: 6 })).toEqual({ row: 3, col: 6 });
    expect(transferPosition("go60", "glove80", { row: 4, col: 2 })).toEqual({ row: 5, col: 2 });
    expect(transferPosition("glove80", null, { row: 3, col: 1 })).toBeUndefined();

    expect(thumbTransferMap("glove80", "go60")).toEqual(new Map([[3, 0], [4, 1], [5, 2]]));
    expect(thumbTransferMap("go60", "glove80")).toEqual(new Map([[0, 3], [1, 4], [2, 5]]));
    expect(thumbTransferMap("glove80", null)).toBeNull();
  });
});

