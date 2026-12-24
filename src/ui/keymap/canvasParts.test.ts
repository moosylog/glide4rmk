import { describe, expect, it } from "vitest";
import type { CanvasPart, PartBoard } from "../shared/canvas/part";
import type { KeyView } from "../../model/keyboard";
import { combineParts } from "./canvasParts";

const key = { row: 0, col: 0 } as KeyView;

describe("combineParts", () => {
  it("adds every look, a later one over an earlier, and marks a key any part marks", () => {
    const parts: CanvasPart[] = [{ look: () => ({ usedBy: true, staged: true }) }, {}, { look: () => ({ suggested: true, staged: false }) }];
    expect(combineParts(parts).look(key, undefined)).toEqual({ usedBy: true, suggested: true, staged: true });
  });

  it("puts the menu entries in the order of the parts, and shows the first board", () => {
    const board = {} as PartBoard;
    const all = combineParts([{ menu: () => [{ heading: "a" }, "-"], board: null }, { board }, { menu: () => [{ heading: "b" }], board: {} as PartBoard }]);
    expect(all.menu(key, () => {})).toEqual([{ heading: "a" }, "-", { heading: "b" }]);
    expect(all.board).toBe(board);
    expect(combineParts([{}]).board).toBeNull();
  });

  it("has no bar when no part shows one, so the touch hint stays", () => {
    expect(combineParts([{}, { bar: null }]).bars).toHaveLength(0);
    expect(combineParts([{}, { bar: "bar", message: "Refused" }])).toMatchObject({ bars: ["bar"], message: "Refused" });
  });
});
