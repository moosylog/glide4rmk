import { describe, expect, it } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench } from "../test/harness";
import { DEFAULT_TIMING } from "../model/lighting/effect";
import { ledNodesOf } from "./apply";
import { lightsShown } from "./lights-shown";

const RED = { Solid: { color: { r: 255, g: 0, b: 0 } } };
const BLINK = { Blink: { color: RED.Solid.color, period_ms: 500, phase_ms: 0, duty: 50 } };
const BREATHE = { Breathe: { color: RED.Solid.color, period_ms: 2000, phase_ms: 0, step_ms: 16 } };

describe("what the keyboard shows", () => {
  it("shows the effects and background alone on Effects, for an opened file", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "live" }, async ({ state }) => {
      const shown = lightsShown(state(), { layer: 0, tab: "all" });
      expect(shown.effects).not.toBeNull();
      expect(shown.brightness).toBeGreaterThan(0);
      expect(shown.cells.size).toBe(0);
    });
  });

  it("shows your key colors, sent or not, each with its effect, and alone", async () => {
    await withTestWorkbench({ ...glove80Board, seedScenes: [] }, { mode: "draft", io: (bundle) => ({ ledNodes: ledNodesOf(bundle) }) }, async ({ state, io }) => {
      const light = { kind: "color", color: RED.Solid.color, effect: "Blink", timing: { ...DEFAULT_TIMING, periodMs: 500 } } as const;
      expect(await io.apply("set_key_light", { layer: 0, leds: [30], light })).toMatchObject({ ok: true });
      const shown = lightsShown(state(), { layer: 0, tab: "key" });
      expect(shown.cells.get(30)?.effect).toEqual(BLINK);
      expect(shown.effects).toBeNull();
      expect(shown.background).toBeNull();
      expect(lightsShown(state(), { layer: 0, tab: "status" }).cells.has(30)).toBe(false);
    });
  });

  it("is dark with the lights off", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ state, io }) => {
      const lighting = state().want.lightingState!;
      io.setLightingState({ ...lighting, output_enabled: false });
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(lightsShown(state(), { layer: 0, tab: "all" }).brightness).toBe(0);
    });
  });

  it("lights every status light of the layer in its on color, on the Status tab", async () => {
    await withTestWorkbench({ ...glove80Board, seedScenes: [] }, { mode: "draft", io: (bundle) => ({ ledNodes: ledNodesOf(bundle) }) }, async ({ state, io }) => {
      const on = RED.Solid.color;
      const above = { r: 0, g: 0, b: 255 };
      expect(await io.apply("set_key_light", { layer: 0, leds: [30], light: { kind: "lock", lock: "caps_lock", on, off: null } })).toMatchObject({ ok: true });
      expect(await io.apply("set_key_light", { layer: 0, leds: [31], light: { kind: "battery", level: 40, below: on, above } })).toMatchObject({ ok: true });
      const shown = lightsShown(state(), { layer: 0, tab: "status" });
      expect(shown.cells.get(30)?.effect).toEqual(RED);
      expect(shown.cells.get(31)?.effect).toEqual({ Solid: { color: above } });
      expect(lightsShown(state(), { layer: 0, tab: "key" }).cells.has(30)).toBe(false);
    });
  });

  it("keeps a status light's blink and breathe", async () => {
    await withTestWorkbench({ ...glove80Board, seedScenes: [] }, { mode: "draft", io: (bundle) => ({ ledNodes: ledNodesOf(bundle) }) }, async ({ state, io }) => {
      const light = { kind: "lock", lock: "caps_lock", on: RED.Solid.color, off: null } as const;
      expect(await io.apply("set_key_light", { layer: 0, leds: [30, 31], light })).toMatchObject({ ok: true });
      io.setRules(state().want.runtimeConditionalScenes.map((rule) => ({ ...rule, cell: { ...rule.cell, effect: rule.cell.led_id === 30 ? BLINK : BREATHE } })));
      await new Promise((resolve) => setTimeout(resolve, 0));
      const shown = lightsShown(state(), { layer: 0, tab: "status" });
      expect(shown.cells.get(30)?.effect).toEqual(BLINK);
      expect(shown.cells.get(31)?.effect).toEqual(BREATHE);
    });
  });

  it("shows a timing as it is typed, until what you want changes", async () => {
    await withTestWorkbench({ ...glove80Board, seedScenes: [] }, { mode: "draft", io: (bundle) => ({ ledNodes: ledNodesOf(bundle) }) }, async ({ state, io }) => {
      const typed = { base: state().want, leds: [30], effect: BLINK };
      const at = (unapplied: Parameters<typeof lightsShown>[1]["unapplied"]) => lightsShown(state(), { layer: 0, tab: "key", unapplied }).cells.get(30)?.effect;
      expect(at({ typed })).toEqual(BLINK);
      expect(at({ typed: { ...typed, replaces: RED } })).toBeUndefined();
      const light = { kind: "color", color: RED.Solid.color, effect: "Solid", timing: DEFAULT_TIMING } as const;
      await io.apply("set_key_light", { layer: 0, leds: [30], light });
      expect(at({ typed })).toEqual(RED);
    });
  });
});
