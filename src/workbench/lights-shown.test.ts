import { describe, expect, it } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench } from "../test/harness";
import { DEFAULT_TIMING } from "../model/lighting/effect";
import { ledNodesOf } from "./apply";
import { lightsShown } from "./lights-shown";

const RED = { Solid: { color: { r: 255, g: 0, b: 0 } } };

describe("what the keyboard shows", () => {
  it("reads an opened file with no keyboard", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "live" }, async ({ state }) => {
      const shown = lightsShown(state(), { layer: 0 });
      expect(shown.effects).not.toBeNull();
      expect(shown.brightness).toBeGreaterThan(0);
    });
  });

  it("shows your changes, sent or not", async () => {
    await withTestWorkbench({ ...glove80Board, seedScenes: [] }, { mode: "draft", io: (bundle) => ({ ledNodes: ledNodesOf(bundle) }) }, async ({ state, io }) => {
      const light = { kind: "color", color: RED.Solid.color, effect: "Solid", timing: DEFAULT_TIMING } as const;
      expect(await io.apply("set_key_light", { layer: 0, leds: [30], light })).toMatchObject({ ok: true });
      expect(lightsShown(state(), { layer: 0 }).cells.get(30)?.effect).toEqual(RED);
    });
  });

  it("is dark with the lights off", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ state, io }) => {
      const lighting = state().want.lightingState!;
      io.setLightingState({ ...lighting, output_enabled: false });
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(lightsShown(state(), { layer: 0 }).brightness).toBe(0);
    });
  });
});
