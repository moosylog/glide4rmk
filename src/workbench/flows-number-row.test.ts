// The shipped "Symbols on the number row" Flow: the four ways to give the number,
// run for real on the plain Glove80, then run again and restored.

import { beforeAll, describe, expect, it } from "vitest";
import type { Flow } from "../operations/flows";
import type { KeyAction } from "../model/wire";
import { withTestWorkbench } from "../test/harness";
import { shippedFlows } from "./flow-catalog";
import { morseProfilesOf } from "./wanted";

let flow: Flow;
beforeAll(async () => {
  const { flows, problems } = await shippedFlows();
  expect(problems).toEqual([]);
  flow = flows.find(({ uid }) => uid === "number_row_symbols")!;
});

const ROW = [0, 1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13];
const keyAt = (layers: KeyAction[][], col: number) => layers[0][14 + col];
const PLAIN = ["Equal", "Kc1", "Kc2", "Kc3", "Kc4", "Kc5", "Kc6", "Kc7", "Kc8", "Kc9", "Kc0", "Minus"];
const plain = (hid: string) => ({ Single: { Key: { Hid: hid } } });
const usedForks = (want: { forks: { trigger: unknown }[] }) => want.forks.filter((fork) => fork.trigger !== "No");

/** A build with room for a fork per number key; the standard MoErgo firmware holds 8. */
const ROOMY = { limits: { forks: 16 } };

describe("Symbols on the number row", () => {
  it("Shift for numbers does not fit the standard firmware's forks, and changes nothing", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, flows }) => {
      const before = state().want;
      const result = await io.runFlow(flow, { behavior_type: "mod-morph", add_labels: "yes" }, flows);
      expect(result).toMatchObject({ ok: false, message: expect.stringContaining("Every fork slot is in use") });
      expect(state().want).toEqual(before);
    });
  });

  it("Shift for numbers: a fork per key, the keys stay plain, a second run changes nothing, Restore takes them away", async () => {
    await withTestWorkbench({ fixture: "plain", board: ROOMY }, { mode: "draft" }, async ({ io, state, flows }) => {
      expect(await io.runFlow(flow, { behavior_type: "mod-morph", add_labels: "yes" }, flows)).toMatchObject({ ok: true });
      expect(ROW.map((col) => keyAt(state().want.layers, col))).toEqual(PLAIN.map(plain));
      const forks = usedForks(state().want);
      expect(forks).toHaveLength(12);
      // `!` by itself, `1` with Shift; the fork is for the base layer only.
      const bang = forks.find((fork) => JSON.stringify(fork.trigger) === JSON.stringify(plain("Kc1")))!;
      expect(bang).toMatchObject({ negative_output: { Single: { KeyWithModifier: ["Kc1", { left_shift: true }] } }, positive_output: plain("Kc1"), layers: 1 });
      expect(bang).toMatchObject({ match_any: { modifiers: { left_shift: true, right_shift: true, left_ctrl: false } } });
      expect(state().notes.decorations["0.15"]).toMatchObject({ label: "! 1" });

      const done = state().want;
      const again = await io.runFlow(flow, { behavior_type: "mod-morph", add_labels: "yes" }, flows);
      expect(again).toMatchObject({ ok: true });
      expect(state().want).toEqual(done);

      expect(await io.runFlow(flow, { behavior_type: "restore", add_labels: "yes" }, flows)).toMatchObject({ ok: true });
      expect(usedForks(state().want)).toHaveLength(0);
      expect(state().notes.decorations["0.15"]).toBeUndefined();
    });
  });

  it("Hold: a tap-hold per key on one timing profile, the symbol on tap and the number on hold", async () => {
    await withTestWorkbench({ fixture: "plain", board: ROOMY }, { mode: "draft" }, async ({ io, state, flows }) => {
      expect(await io.runFlow(flow, { behavior_type: "hold-tap", add_labels: "no" }, flows)).toMatchObject({ ok: true });
      const profile = morseProfilesOf(state()).find((entry) => entry.name === "numrow_primeagen_v1")!;
      expect(profile).toBeDefined();
      expect(keyAt(state().want.layers, 1)).toEqual({ TapHold: [{ KeyWithModifier: ["Kc1", expect.objectContaining({ left_shift: true })] }, { Key: { Hid: "Kc1" } }, profile.index] });
      expect(keyAt(state().want.layers, 0)).toEqual({ TapHold: [{ KeyWithModifier: ["Equal", expect.objectContaining({ left_shift: true })] }, { KeyWithModifier: ["Kc2", expect.objectContaining({ left_shift: true })] }, profile.index] });
      expect(state().notes.decorations["0.15"]).toBeUndefined();
    });
  });

  it("Double-tap: a tap pattern per key; changing to Shift takes the patterns away", async () => {
    await withTestWorkbench({ fixture: "plain", board: ROOMY }, { mode: "draft" }, async ({ io, state, flows }) => {
      expect(await io.runFlow(flow, { behavior_type: "tap-dance", add_labels: "yes" }, flows)).toMatchObject({ ok: true });
      const slots = ROW.map((col) => (keyAt(state().want.layers, col) as { Morse: number }).Morse);
      expect(new Set(slots).size).toBe(12);
      expect(state().want.morse[slots[1]].actions).toEqual([[2, { KeyWithModifier: ["Kc1", expect.objectContaining({ left_shift: true })] }], [4, { Key: { Hid: "Kc1" } }]]);
      const done = state().want;
      expect(await io.runFlow(flow, { behavior_type: "tap-dance", add_labels: "yes" }, flows)).toMatchObject({ ok: true });
      expect(state().want).toEqual(done);

      expect(await io.runFlow(flow, { behavior_type: "mod-morph", add_labels: "yes" }, flows)).toMatchObject({ ok: true });
      expect(state().want.morse.filter((morse) => morse.actions.length > 0)).toHaveLength(0);
      expect(usedForks(state().want)).toHaveLength(12);
    });
  });

  it("runs on the Go60 too: its number row is the first row", async () => {
    await withTestWorkbench({ fixture: "go60-magic", board: ROOMY }, { mode: "draft" }, async ({ io, state, flows }) => {
      expect(await io.runFlow(flow, { behavior_type: "mod-morph", add_labels: "no" }, flows)).toMatchObject({ ok: true });
      expect(ROW.map((col) => state().want.layers[0][col])).toEqual(PLAIN.map(plain));
      expect(usedForks(state().want).length).toBeGreaterThanOrEqual(12);
    });
  });
});
