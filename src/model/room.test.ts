import { describe, expect, it } from "vitest";
import { emptyCombo, emptyFork, emptyMorse } from "./slots";
import { moreCharacters, roomGroups, roomRows, type RoomLayout } from "./room";

/** A board with no profile: the counting asks for nothing but its limits. */
const blank: RoomLayout = {
  layers: [[], [], []],
  metadata: [],
  scenes: [],
  macroOps: [],
  combos: [emptyCombo()],
  morse: [emptyMorse()],
  forks: [emptyFork()],
  holdKeys: 0,
  rules: 0,
  timings: 0,
};
const solid = (r: number) => ({ Solid: { color: { r, g: 0, b: 0 } } });

describe("room", () => {
  it("lists only the tables the keyboard has", () => {
    expect(roomRows(blank, { layers: 3 }).map((row) => row.id)).toEqual(["layers"]);
    expect(roomRows(blank, {})).toEqual([]);
    expect(roomRows(blank, { combos: 0, keyLights: 0 })).toEqual([]);
  });

  it("counts one light per key and layer, and each different light once", () => {
    const scenes = [
      { layer: 0, led_id: 1, effect: solid(1) },
      { layer: 0, led_id: 1, effect: solid(2) },
      { layer: 1, led_id: 1, effect: solid(2) },
    ];
    const rows = roomRows({ ...blank, scenes }, { keyLights: 10, differentLights: 10 });
    expect(rows.map((row) => row.used)).toEqual([2, 1]);
  });

  it("charges macro text a byte for every empty slot, and says how much more fits", () => {
    const [text] = roomRows(blank, { macroText: 16, macros: 4 });
    expect(text).toMatchObject({ id: "macroText", used: 4, touched: false, nearly: false });
    expect(moreCharacters(text)).toBe(6);
    expect(moreCharacters({ used: 20, capacity: 16 })).toBe(0);
  });

  it("works with very small limits, and over them", () => {
    const layout = { ...blank, holdKeys: 3 };
    expect(roomRows(layout, { holdKeys: 1 })[0]).toMatchObject({ used: 3, capacity: 1, nearly: true });
    expect(roomRows(blank, { holdKeys: 1 })[0]).toMatchObject({ used: 0, nearly: false });
  });

  it("lists the light rules and timings only when nearly full", () => {
    expect(roomRows({ ...blank, rules: 1 }, { rules: 100, timings: 16 })).toEqual([]);
    expect(roomRows({ ...blank, rules: 90 }, { rules: 100 }).map((row) => row.id)).toEqual(["rules"]);
  });

  it("puts nearly full first, then a few used rows, and folds the rest", () => {
    const rows = roomRows({ ...blank, holdKeys: 9, rules: 0 }, { layers: 16, holdKeys: 10, combos: 8, morse: 8, forks: 8 }, { morse: 2 });
    const { check, plenty, rest } = roomGroups(rows);
    expect(check.map((row) => row.id)).toEqual(["holdKeys"]);
    expect(plenty.map((row) => row.id)).toEqual(["morse", "layers"]);
    expect(rest.map((row) => row.id)).toEqual(["combos", "forks"]);
  });
});
