// The shipped "Mouse keys" Flows (one per board): GLIDE's keys on a Mouse layer, the
// layer-tap on a thumb key, and no speed layers.

import { beforeAll, describe, expect, it } from "vitest";
import type { Flow } from "../operations/flows";
import type { KeyAction } from "../model/wire";
import { withTestWorkbench, type FixtureName } from "../test/harness";
import { shippedFlows } from "./flow-catalog";

const flowsByUid: Record<string, Flow> = {};
beforeAll(async () => {
  const { flows, problems } = await shippedFlows();
  expect(problems).toEqual([]);
  for (const flow of flows) flowsByUid[flow.uid] = flow;
});

const mouse = (hid: string): KeyAction => ({ Single: { Key: { Hid: hid } } }) as KeyAction;

// A move key, a scroll key and a click key as GLIDE has them, and the thumb that holds the layer.
const BOARDS: { fixture: FixtureName; uid: string; used: number; left: [number, number]; scroll: [number, number]; click: [number, number]; thumb: [number, number] }[] = [
  { fixture: "plain", uid: "mouse_keys_glove80", used: 3, left: [3, 2], scroll: [2, 10], click: [5, 10], thumb: [4, 7] },
  { fixture: "go60-magic", uid: "mouse_keys_go60", used: 4, left: [2, 2], scroll: [1, 1], click: [4, 10], thumb: [2, 6] },
];

describe.each(BOARDS)("Mouse keys on $fixture", ({ fixture, uid, used, left, scroll, click, thumb }) => {
  const at = ([row, col]: [number, number]) => row * 14 + col;

  it("adds the Mouse layer with GLIDE's keys and the layer-tap, as one step, and no speed layers", async () => {
    await withTestWorkbench({ fixture }, { mode: "draft" }, async ({ io, state, flows }) => {
      const before = state().want.layers;
      const run = await io.runFlow(flowsByUid[uid], {}, flows);
      expect(run).toMatchObject({ ok: true });
      expect(state().history.past).toHaveLength(1);
      const layer = state().want.layers[used];
      expect(layer[at(left)]).toEqual(mouse("MouseLeft"));
      expect(layer[at(scroll)]).toEqual(mouse("MouseWheelUp"));
      expect(layer[at(click)]).toEqual(mouse("MouseBtn2"));
      // Nothing else is on a layer after it: the speed layers are not added.
      expect(state().want.layers[used + 1].every((action) => action === "Transparent")).toBe(true);
      expect(layer.filter((action) => action !== "Transparent").length).toBe(uid === "mouse_keys_go60" ? 15 : 26);
      const baseThumb = before[0][at(thumb)];
      const tapped = typeof baseThumb === "object" ? (baseThumb as { Single?: unknown }).Single : undefined;
      if (typeof tapped === "object" && tapped !== null && "Key" in tapped) {
        expect(state().want.layers[0][at(thumb)]).toEqual({ TapHold: [tapped, { LayerOn: used }, expect.any(Number)] });
      } else {
        expect(state().want.layers[0][at(thumb)]).toEqual(baseThumb);
      }
    });
  });

  it("leaves your layout alone when it has a Mouse layer", async () => {
    await withTestWorkbench({ fixture }, { mode: "draft" }, async ({ io, state, flows }) => {
      expect(await io.runFlow(flowsByUid[uid], {}, flows)).toMatchObject({ ok: true });
      const after = state().want;
      expect(await io.runFlow(flowsByUid[uid], {}, flows)).toMatchObject({ ok: true, message: expect.stringContaining("already has a layer named Mouse") });
      expect(state().want).toBe(after);
    });
  });
});
