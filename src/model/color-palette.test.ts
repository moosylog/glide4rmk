import { describe, expect, it } from "vitest";
import { keyPalette, lightPalette } from "./color-palette";
import type { LightingEffect } from "./lighting-types";
import { BLACK_EFFECT } from "./lighting/preview";
import { withStatusLight } from "./lighting/status-light";

const RED = { r: 255, g: 0, b: 0 };
const BLUE = { r: 0, g: 0, b: 255 };
const solid = (color = RED): LightingEffect => ({ Solid: { color } });
const cell = (led_id: number, effect: LightingEffect) => ({ led_id, effect, ttl_ms: undefined });

const decorations = {
  "0.1": { background: "#FF0000", color: "#ff0000" },
  "0.2": { background: "#0000ff", label: "x" },
  "1.1": { color: "#ff0000" },
  "1.2": { background: "#000000" },
};
const cells = [[cell(1, solid(BLUE)), cell(2, solid()), cell(3, BLACK_EFFECT)], [cell(1, solid(BLUE))]];

describe("the key palette", () => {
  it("lists background and text colors, most used first, the presets left out", () => {
    expect(keyPalette(decorations).used()).toEqual(["#ff0000", "#0000ff", "#000000"]);
    expect(keyPalette(decorations).used(["#000000", "#0000FF"])).toEqual(["#ff0000"]);
  });

  it("counts a key once, however many of its fields have the color", () => {
    expect(keyPalette(decorations).usage("#Ff0000")).toEqual({ keys: 2, layers: 2 });
  });

  it("recolors both fields on every layer and leaves the rest", () => {
    const { count, change } = keyPalette(decorations).recolor("#ff0000", "#00ff00");
    expect(count).toBe(2);
    expect(change).toEqual({ ...decorations, "0.1": { background: "#00ff00", color: "#00ff00" }, "1.1": { color: "#00ff00" } });
  });
});

describe("the light palette", () => {
  it("lists the lit colors of cells and rules, without black and without any key color", () => {
    const palette = lightPalette(cells, []);
    expect(palette.used()).toEqual(["#0000ff", "#ff0000"]);
    expect(palette.usage("#0000FF")).toEqual({ keys: 2, layers: 2 });
    expect(palette.usage("#000000")).toEqual({ keys: 0, layers: 0 });
  });

  it("recolors every cell of one color and keeps its effect", () => {
    const breathing: LightingEffect = { Breathe: { color: RED, period_ms: 900, phase_ms: 0, step_ms: 16 } };
    const { count, change } = lightPalette([[cell(1, solid()), cell(2, breathing), cell(3, solid(BLUE))]], []).recolor("#ff0000", "#0000ff");
    expect(count).toBe(2);
    expect(change.rules).toBeNull();
    expect(change.layers).toEqual([{ layer: 0, cells: [cell(1, solid(BLUE)), cell(2, { Breathe: { color: BLUE, period_ms: 900, phase_ms: 0, step_ms: 16 } })] }]);
  });

  it("keeps a connection light's own color out", () => {
    const ble = withStatusLight([], 0, 1, { kind: "bluetooth", profile: 0 });
    expect(lightPalette([], ble).used()).toEqual([]);
    expect(lightPalette([], ble).recolor("#00c020", "#ff0000")).toEqual({ count: 0, change: { layers: [], rules: null } });
  });
});
