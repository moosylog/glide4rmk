import { describe, expect, it } from "vitest";
import type { KeyAction, LightingOverlayCell } from "../model/wire";
import { started } from "../model/busy-state";
import { guardOf } from "./guard";
import { withTestWorkbench, type TestBoard, type TestWorkbench } from "../test/harness";
import { plain36Board } from "../session/mock/plain36";
import { draftGroups, draftSize, type KeptDraft } from "./draft/changes";
import { lightingDraftFor } from "./lighting-drafts";

const red = { led_id: 3, effect: { Solid: { r: 255, g: 0, b: 0 } } } as unknown as LightingOverlayCell;

const WITHOUT_RGB: Array<[string, TestBoard]> = [
  ["a Glove80 without lighting or pointing", { fixture: "plain", board: { lighting: false, pointing: false } }],
  ["the plain 36", plain36Board],
];

describe("the io's draft edits", () => {
  it("paints, then drops, on a Glove80", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state }) => {
      expect(await io.paintLights(0, [red])).toMatchObject({ ok: true });
      expect(lightingDraftFor(state(), 0)[3]).toBeDefined();
      expect(draftSize(draftGroups(state()))).toBeGreaterThan(0);
      await io.discard();
      expect(draftSize(draftGroups(state()))).toBe(0);
    });
  });

  it.each(WITHOUT_RGB)("on %s, refuses lights, rules and pointing and leaves the draft empty", async (_, board) => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state }) => {
      expect(await io.paintLights(0, [red], [4])).toMatchObject({ ok: false });
      expect(await io.setLayerLights(0, [red])).toMatchObject({ ok: false });
      expect(await io.setRules([])).toMatchObject({ ok: false });
      expect(await io.setPointing({} as never)).toMatchObject({ ok: false });
      expect(draftSize(draftGroups(state()))).toBe(0);
    });
  });
});

const layerOn = (layer: number) => ({ Single: { LayerOn: layer } }) as unknown as KeyAction;
const NO = "No" as unknown as KeyAction;

/** A file that holds no way to layer 1, and a draft whose one group adds one. */
async function onlyTheDraftReaches1({ io, state, dispatch, bundle }: TestWorkbench) {
  const cols = bundle.caps.num_cols;
  for (const [index, action] of (state().want.layers[0] ?? []).entries()) {
    if (JSON.stringify(action).includes('"LayerOn":1}')) dispatch({ type: "keyStage", layer: 0, row: Math.floor(index / cols), col: index % cols, action: NO });
  }
  expect(await io.applyBatch()).toMatchObject({ ok: true });
  expect(await io.setKey(0, 0, 0, layerOn(1))).toMatchObject({ ok: true });
  const groups = draftGroups(state());
  expect(groups).toHaveLength(1);
  return groups[0];
}

const CUT_OFF = { ok: false, guarded: true, findings: [expect.objectContaining({ tier: "ask", rule: "unreachable-layer" })] };

describe("the io's draft edits through Guard and the busy check (todo 82)", () => {
  it("refuses, with Guard's findings, discarding the group that keeps a layer reachable when nobody is asked", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async (bench) => {
      const group = await onlyTheDraftReaches1(bench);
      expect(await bench.io.discard(group)).toMatchObject({ ...CUT_OFF, reason: "unanswered" });
      expect(bench.state().want.layers[0][0]).toEqual(layerOn(1));
    });
  });

  it("asks through the voice before that discard: no keeps the group, yes drops it", async () => {
    let answer = false;
    const asked: string[][] = [];
    const io = (bundle: { caps: { num_cols: number } }) => ({
      judge: guardOf(bundle.caps.num_cols, { ask: async (asks) => (asked.push(asks.map(({ rule }) => rule)), answer) }),
    });
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft", io }, async (bench) => {
      const group = await onlyTheDraftReaches1(bench);
      expect(await bench.io.discard(group)).toMatchObject({ ...CUT_OFF, reason: "rejected" });
      answer = true;
      expect(await bench.io.discard(group)).toMatchObject({ ok: true, went: "file" });
      expect(draftSize(draftGroups(bench.state()))).toBe(0);
      expect(asked).toEqual([["unreachable-layer"], ["unreachable-layer"]]);
    });
  });

  it("refuses every draft edit while Send runs, and changes nothing", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, dispatch }) => {
      expect(await io.paintLights(0, [red])).toMatchObject({ ok: true });
      dispatch({ type: "busy", busy: started("batch") });
      const want = state().want;
      const kept: KeptDraft = { version: 2, changes: [], size: 0 };
      for (const refusal of [
        await io.paintLights(0, [{ ...red, led_id: 4 }]),
        await io.setLayerLights(0, []),
        await io.setRules([]),
        await io.resetRules(),
        await io.resetPointing(),
        await io.discard(draftGroups(state())[0]),
        await io.discard(),
        await io.restoreDraft(kept),
        await io.setWakeLayers(3),
      ]) {
        expect(refusal).toMatchObject({ ok: false, reason: "busy" });
      }
      expect(state().want).toBe(want);
    });
  });
});
