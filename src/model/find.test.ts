import { describe, expect, it } from "vitest";
import { hasEveryWord, layersFound } from "./find";

describe("finding by what was typed", () => {
  it("finds a name that holds every word, in any order and case", () => {
    expect(hasEveryWord("Copy line Macro", "macro copy")).toBe(true);
    expect(hasEveryWord("Copy line Macro", "copy paste")).toBe(false);
    expect(hasEveryWord("anything", "  ")).toBe(false);
  });

  it("finds a layer by its name or its number, the whole text as typed", () => {
    const layers = [
      { index: 0, name: "Base" },
      { index: 1, name: "Lower" },
      { index: 2, name: "Magic" },
    ];
    expect(layersFound(layers, "low")).toEqual([layers[1]]);
    expect(layersFound(layers, "layer 2")).toEqual([layers[2]]);
    expect(layersFound(layers, "")).toEqual([]);
  });
});
