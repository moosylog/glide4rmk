// The shipped "Symbol layer" Flow: GLIDE's layer, key by key, on the Glove80
// and the Go60, with its `..` macro and the layer-tap on the right thumb key.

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

const single = (hid: string): KeyAction => ({ Single: { Key: { Hid: hid } } }) as KeyAction;
const shifted = (hid: string): KeyAction => ({ Single: { KeyWithModifier: [hid, { left_ctrl: false, left_shift: true, left_alt: false, left_gui: false, right_ctrl: false, right_shift: false, right_alt: false, right_gui: false }] } }) as KeyAction;

// Where GLIDE puts its `..` key, `!` and the thumb that holds the layer, per board.
const BOARDS: { fixture: FixtureName; dots: [number, number]; bang: [number, number]; thumb: [number, number]; cols: number; used: number; dotColour: string; uid: string }[] = [
  { fixture: "plain", dots: [5, 0], bang: [2, 0], thumb: [3, 7], cols: 14, used: 3, dotColour: "#e5feff", uid: "symbol_layer_glove80" },
  { fixture: "go60-magic", dots: [4, 11], bang: [1, 0], thumb: [2, 7], cols: 14, used: 4, dotColour: "#fffec9", uid: "symbol_layer_go60" },
];

describe.each(BOARDS)("Symbol layer on $fixture", ({ fixture, dots, bang, thumb, cols, used, dotColour, uid }) => {
  const flow = () => flowsByUid[uid];
  it("adds the layer after the last, the macro, and the layer-tap, as one step", async () => {
    await withTestWorkbench({ fixture }, { mode: "draft" }, async ({ io, state, flows }) => {
      const before = state().want;
      const count = used;
      const baseThumb = before.layers[0][thumb[0] * cols + thumb[1]];
      const run = await io.runFlow(flow(), {}, flows);
      expect(run).toMatchObject({ ok: true });
      expect(state().history.past).toHaveLength(1);
      const want = state().want;
      const layer = want.layers[count];
      expect(layer).toBeDefined();
      expect(want.layers.slice(0, count).map((each, i) => (i === 0 ? each.filter((_, at) => at !== thumb[0] * cols + thumb[1]) : each))).toEqual(
        before.layers.slice(0, count).map((each, i) => (i === 0 ? each.filter((_, at) => at !== thumb[0] * cols + thumb[1]) : each)),
      );
      expect(layer[bang[0] * cols + bang[1]]).toEqual(shifted("Kc1"));
      // The macro types two dots; its key presses it.
      const macro = (layer[dots[0] * cols + dots[1]] as { Single: { TriggerMacro: number } }).Single.TriggerMacro;
      expect(want.macroOps?.[macro]).toEqual([{ Tap: { Key: { Hid: "Dot" } } }, { Tap: { Key: { Hid: "Dot" } } }]);
      expect(state().notes.labels.macros?.[macro]?.name).toBe("symb_dotdot_v1_TKZ");
      // The keys GLIDE leaves empty do nothing.
      expect(layer.filter((action) => action === "No").length).toBeGreaterThan(10);
      // The thumb key: tap for what it was, hold for Symbol, when it was a plain key.
      const upgraded = want.layers[0][thumb[0] * cols + thumb[1]];
      const tapped = typeof baseThumb === "object" ? (baseThumb as { Single?: unknown }).Single : undefined;
      if (typeof tapped === "object" && tapped !== null && "Key" in tapped) {
        expect(upgraded).toEqual({ TapHold: [tapped, { LayerOn: count }, expect.any(Number)] });
        expect(run.report?.lines[2].ok).toBe(true);
      } else {
        expect(upgraded).toEqual(baseThumb);
        expect(run.report?.lines[2].ok).toBe(false);
      }
      // GLIDE's colours and labels are the layer's decorations.
      expect(state().notes.decorations[`${count}.${bang[0] * cols + bang[1]}`]).toMatchObject({ background: "#fbe6fe" });
      expect(state().notes.decorations[`${count}.${dots[0] * cols + dots[1]}`]).toMatchObject({ background: dotColour });
    });
  });

  it("refuses a second run: the layer is there", async () => {
    await withTestWorkbench({ fixture }, { mode: "draft" }, async ({ io, state, flows }) => {
      expect(await io.runFlow(flow(), {}, flows)).toMatchObject({ ok: true });
      const after = state().want;
      expect(await io.runFlow(flow(), {}, flows)).toMatchObject({ ok: false, message: expect.stringContaining('A layer named "Symbol" already exists') });
      expect(state().want).toBe(after);
    });
  });
});

describe("Symbol layer keys", () => {
  const flow = () => flowsByUid.symbol_layer_glove80;
  it("types GLIDE's symbols on the Glove80: the left number row, then the sticky modifiers", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, flows }) => {
      const count = 3;
      await io.runFlow(flow(), {}, flows);
      const layer = state().want.layers[count];
      expect(layer.slice(14, 20)).toEqual([single("Grave"), shifted("Kc6"), shifted("Kc9"), shifted("Kc0"), single("Semicolon"), single("Comma")]);
      expect(layer[5 * 14 + 9]).toEqual({ Single: { OneShotModifier: expect.objectContaining({ right_shift: true, left_shift: false }) } });
    });
  });
});
