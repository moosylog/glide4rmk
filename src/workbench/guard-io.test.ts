// Guard at the io with nobody to ask (`guardOf`'s plain voice): what a Flow,
// a test or WebMCP gets. Every write is judged; a refusal says why and what
// Guard found. The screen's voice is tested in ui/guard/guardIo.test.ts.

import { describe, expect, it } from "vitest";
import type { KeyAction } from "../model/action-types";
import { withTestWorkbench } from "../test/harness";

const key = (code: string): KeyAction => ({ Single: { Key: { Hid: code } } }) as KeyAction;
const mo = (layer: number): KeyAction => ({ Single: { LayerOn: layer } }) as KeyAction;

describe("Guard on every write, with nobody to ask", () => {
  it.each(["draft", "live"] as const)("in %s, stops a key pointing at a missing layer and says what it found", async (mode) => {
    await withTestWorkbench({ fixture: "plain" }, { mode }, async ({ io, state, bundle }) => {
      const missing = mo(bundle.caps.num_layers + 3);
      const refused = await io.setKey(0, 0, 0, missing);
      expect(refused).toMatchObject({ ok: false, guarded: true, reason: "stopped" });
      expect(refused.ok ? [] : refused.findings).not.toHaveLength(0);
      expect(state().want.layers[0][0]).not.toEqual(missing);
    });
  });

  it("refuses a key that cuts a layer off, as nobody was asked", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, bundle }) => {
      const cols = bundle.caps.num_cols;
      const ways = (state().want.layers[0] ?? []).flatMap((action, index) => (JSON.stringify(action).includes('"LayerOn":1}') ? [index] : []));
      // Every way but one cleared in a single write is a cut-off too; one key at a time ends on the last.
      const refused = await io.writeKeys(ways.map((index) => ({ layer: 0, row: Math.floor(index / cols), col: index % cols, action: key("C") })));
      expect(refused).toMatchObject({ ok: false, guarded: true, reason: "unanswered" });
    });
  });

  it("writes a key that breaks nothing, and judges a slot and an Undo", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, bundle }) => {
      expect(await io.setKey(0, 0, 0, key("Z"))).toMatchObject({ ok: true });
      expect(state().want.layers[0][0]).toEqual(key("Z"));
      const fork = { ...state().want.forks[0], trigger: key("Dot"), negative_output: key("Dot"), positive_output: mo(bundle.caps.num_layers + 3) };
      expect(await io.setSlot("forks", 0, fork)).toMatchObject({ ok: false, reason: "stopped" });
      expect(await io.travel("undo")).toMatchObject({ ok: true });
    });
  });

  it("keeps a broken draft off the keyboard at Send", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, dispatch, bundle }) => {
      dispatch({ type: "wantSet", values: [{ item: { kind: "key", layer: 0, offset: 0 }, value: mo(bundle.caps.num_layers + 3) }] });
      expect(await io.applyBatch()).toMatchObject({ ok: false, guarded: true, reason: "stopped" });
    });
  });
});
