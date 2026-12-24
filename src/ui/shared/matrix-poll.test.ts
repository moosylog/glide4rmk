import { describe, expect, it } from "vitest";
import { pressedMatrixIndices } from "./matrix-poll";

describe("matrix bitmap decoding", () => {
  it("honors per-row byte padding", () => {
    expect(pressedMatrixIndices([0b00000010, 0b00000000, 0b00000100, 0], 2, 12)).toEqual([
      1, 14,
    ]);
  });
});
