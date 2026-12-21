// The shipped "Switch between macOS and Windows" Flow on the plain Glove80: Ctrl and
// GUI trade places, twice puts everything back, and the Redo option trades its pair.

import { beforeAll, describe, expect, it } from "vitest";
import type { Flow } from "../operations/flows";
import type { KeyAction } from "../model/wire";
import { withTestWorkbench } from "../test/harness";
import { shippedFlows } from "./flow-catalog";

let flow: Flow;
beforeAll(async () => {
  const { flows, problems } = await shippedFlows();
  expect(problems).toEqual([]);
  flow = flows.find(({ uid }) => uid === "macos_windows_swap")!;
});

const NO_MODS = { left_ctrl: false, left_shift: false, left_alt: false, left_gui: false, right_ctrl: false, right_shift: false, right_alt: false, right_gui: false };
const withMods = (hid: string, mods: Partial<typeof NO_MODS>): KeyAction => ({ Single: { KeyWithModifier: [hid, { ...NO_MODS, ...mods }] } }) as KeyAction;
const hold = (hid: string): KeyAction => ({ Single: { Key: { Hid: hid } } }) as KeyAction;

const COPY = withMods("C", { left_ctrl: true });
const PASTE_CMD = withMods("V", { left_gui: true });

describe("Switch between macOS and Windows", () => {
  it("swaps Ctrl and GUI on keys and shortcuts, and a second run puts them back", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, flows }) => {
      await io.writeKeys([
        { layer: 1, row: 1, col: 0, action: COPY },
        { layer: 1, row: 1, col: 1, action: PASTE_CMD },
        { layer: 1, row: 1, col: 2, action: hold("LCtrl") },
      ]);
      const before = state().want.layers;
      const run = await io.runFlow(flow, { redo: "no" }, flows);
      expect(run).toMatchObject({ ok: true });
      const at = (col: number) => state().want.layers[1][14 + col];
      expect(at(0)).toEqual(withMods("C", { left_gui: true }));
      expect(at(1)).toEqual(withMods("V", { left_ctrl: true }));
      expect(at(2)).toEqual(hold("LGui"));
      expect(await io.runFlow(flow, { redo: "no" }, flows)).toMatchObject({ ok: true });
      expect(state().want.layers).toEqual(before);
    });
  });

  it("with Redo, Ctrl+Y and Cmd+Shift+Z trade places, and says Ctrl+Shift+Z is not exact", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, flows }) => {
      await io.writeKeys([
        { layer: 1, row: 1, col: 0, action: withMods("Y", { left_ctrl: true }) },
        { layer: 1, row: 1, col: 1, action: withMods("Z", { left_gui: true, left_shift: true }) },
        { layer: 1, row: 1, col: 2, action: withMods("Z", { left_ctrl: true, left_shift: true }) },
      ]);
      const run = await io.runFlow(flow, { redo: "yes" }, flows);
      expect(run).toMatchObject({ ok: true });
      const at = (col: number) => state().want.layers[1][14 + col];
      expect(at(0)).toEqual(withMods("Z", { left_gui: true, left_shift: true }));
      expect(at(1)).toEqual(withMods("Y", { left_ctrl: true }));
      expect(at(2)).toEqual(withMods("Z", { left_gui: true, left_shift: true }));
      expect(run.report?.lines.map(({ text }) => text)).toContain("1 Ctrl+Shift+Z keys became Cmd+Shift+Z. Running this Flow again turns them into Ctrl+Y, not back into Ctrl+Shift+Z.");
    });
  });

  it("says so when there is no Ctrl or GUI anywhere", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, flows }) => {
      const before = state().want.layers;
      const keys = before.flatMap((layer, index) => layer.flatMap((action, at) => (JSON.stringify(action).match(/ctrl|gui|LCtrl|LGui|RCtrl|RGui/i) ? [{ layer: index, row: Math.floor(at / 14), col: at % 14 }] : [])));
      if (keys.length > 0) await io.writeKeys(keys.map((key) => ({ ...key, action: "No" as KeyAction })));
      const empty = state().want.layers;
      const run = await io.runFlow(flow, { redo: "no" }, flows);
      expect(run).toMatchObject({ ok: true, message: expect.stringContaining("Nothing was changed") });
      expect(state().want.layers).toEqual(empty);
    });
  });
});
