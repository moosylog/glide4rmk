import { describe, expect, it } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench } from "../test/harness";
import { DEFAULT_TIMING } from "../model/lighting/effect";
import { ledNodesOf } from "./apply";
import { lightsDiffer, lightsShown } from "./lights-shown";

const RED = { Solid: { color: { r: 255, g: 0, b: 0 } } };

describe("what the keyboard shows", () => {
  it("reads an opened file with no keyboard", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "live" }, async ({ state }) => {
      const shown = lightsShown(state(), { layer: 0, source: "want" });
      expect(shown.effects).not.toBeNull();
      expect(shown.brightness).toBeGreaterThan(0);
      expect(lightsDiffer(state(), { layer: 0 })).toBe(false);
    });
  });

  it("keeps your changes apart from what is on the keyboard", async () => {
    await withTestWorkbench({ ...glove80Board, seedScenes: [] }, { mode: "draft", io: (bundle) => ({ ledNodes: ledNodesOf(bundle) }) }, async ({ state, io }) => {
      const light = { kind: "color", color: RED.Solid.color, effect: "Solid", timing: DEFAULT_TIMING } as const;
      expect(await io.apply("set_key_light", { layer: 0, leds: [30], light })).toMatchObject({ ok: true });
      expect(lightsShown(state(), { layer: 0, source: "want" }).cells.get(30)?.effect).toEqual(RED);
      expect(lightsShown(state(), { layer: 0, source: "base" }).cells.get(30)?.effect).not.toEqual(RED);
      expect(lightsDiffer(state(), { layer: 0 })).toBe(true);
    });
  });

  it("is dark with the lights off", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ state, io }) => {
      const lighting = state().want.lightingState!;
      io.setLightingState({ ...lighting, output_enabled: false });
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(lightsShown(state(), { layer: 0, source: "want" }).brightness).toBe(0);
    });
  });
});
