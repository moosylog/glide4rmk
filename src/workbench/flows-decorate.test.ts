// The two Flows that decorate keys (ADR 0094): they set the layout's key
// decorations through the `set_key_decorations` operation, so each run is one
// commit and one Undo step, and nothing reaches the keyboard. Real jq, on
// TailorKey for RMK on a Glove80.

import { beforeAll, describe, expect, it } from "vitest";
import type { Flow } from "../operations/flows";
import { withTailorKey } from "../test/tailorkey";
import { shippedFlows } from "./flow-catalog";

const flows: Record<string, Flow> = {};
beforeAll(async () => {
  const shipped = await shippedFlows();
  expect(shipped.problems).toEqual([]);
  for (const flow of shipped.flows) flows[flow.uid] = flow;
});

describe("Auto-label and colour keys", () => {
  it("colours the home row and the shortcuts as one Undo step, and removes them again", async () => {
    await withTailorKey(async (io, state, env) => {
      const layers = state().want.layers;
      const ran = await io.runFlow(flows.auto_decorate, { mode: "colors_labels", os: "win", theme: "tailorkey" }, env);
      expect(ran).toMatchObject({ ok: true });
      const decorations = state().notes.decorations;
      // The base layer's home row, left pinky to left index: row 3, columns 1 to 4.
      expect(decorations["0.43"]).toEqual({ background: "#fbe6fe", icon: "fa-align-left" });
      expect(decorations["0.44"]).toMatchObject({ background: "#e5feff" });
      expect(Object.keys(decorations).length).toBeGreaterThanOrEqual(8);
      expect(state().want.layers).toEqual(layers);

      await io.travel("undo");
      expect(state().notes.decorations).toEqual({});

      await io.runFlow(flows.auto_decorate, { mode: "colors_labels", os: "win", theme: "tailorkey" }, env);
      const removed = await io.runFlow(flows.auto_decorate, { mode: "remove", os: "win", theme: "tailorkey" }, env);
      expect(removed).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual({});
    });
  });

  it("colours only, or labels only, as asked, and swaps the pinky and middle colours on a Mac", async () => {
    await withTailorKey(async (io, state, env) => {
      await io.runFlow(flows.auto_decorate, { mode: "colors", os: "mac", theme: "tailorkey" }, env);
      expect(state().notes.decorations["0.43"]).toEqual({ background: "#d9f9c9", icon: "fa-align-left" });
      expect(Object.values(state().notes.decorations).some((decoration) => decoration.label !== undefined)).toBe(false);
    });
    await withTailorKey(async (io, state, env) => {
      await io.runFlow(flows.auto_decorate, { mode: "labels", os: "win", theme: "tailorkey" }, env);
      const looks = Object.values(state().notes.decorations);
      expect(looks.every((decoration) => decoration.background === undefined)).toBe(true);
    });
  });
});

describe("Style your Magic keys", () => {
  it("styles the keys that hold the Magic layer, and takes the look off with a blank colour", async () => {
    await withTailorKey(async (io, state, env) => {
      const ran = await io.runFlow(flows.magic_key_style, { background: "#d4dde1" }, env);
      expect(ran).toMatchObject({ ok: true });
      const styled = Object.entries(state().notes.decorations);
      expect(styled.length).toBeGreaterThan(0);
      for (const [, decoration] of styled) expect(decoration).toEqual({ background: "#d4dde1", icon: "moergo-long" });

      await io.runFlow(flows.magic_key_style, { background: "" }, env);
      expect(state().notes.decorations).toEqual({});
    });
  });

  it("stops on a colour that is not one, and changes nothing", async () => {
    await withTailorKey(async (io, state, env) => {
      const ran = await io.runFlow(flows.magic_key_style, { background: "blue" }, env);
      expect(ran.ok).toBe(false);
      expect(state().notes.decorations).toEqual({});
    });
  });
});
