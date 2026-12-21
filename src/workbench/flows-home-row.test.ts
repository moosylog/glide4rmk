// The home-row and Autoshift Flows on a real layout, TailorKey for RMK on a
// Glove80 (ADR 0027): they find the home row through the board's key groups,
// name their timing profiles, and add a layer. Real jq, real import.

import { beforeAll, describe, expect, it } from "vitest";
import type { KeyAction } from "../model/wire";
import type { WorkbenchState } from "../model/workbench-state";
import { flowProgram, readFlowOutput, type Flow } from "../operations/flows";
import { nodeJq } from "../test/jq";
import { withTailorKey } from "../test/tailorkey";
import { shippedFlows } from "./flow-catalog";
import { morseProfilesOf } from "../model/wanted";

const flows: Record<string, Flow> = {};
beforeAll(async () => {
  const shipped = await shippedFlows();
  expect(shipped.problems).toEqual([]);
  for (const flow of shipped.flows) flows[flow.uid] = flow;
});

const HOME = [1, 2, 3, 4, 9, 10, 11, 12];
const home = (state: WorkbenchState, layer: number) => HOME.map((col) => state.want.layers[layer][3 * 14 + col]);
const key = (hid: string): KeyAction => ({ Single: { Key: { Hid: hid } } }) as KeyAction;
const profile = (state: WorkbenchState, name: string) => morseProfilesOf(state).find((entry) => entry.name === name);
const FINGER_PROFILES = ["HRM_index_v1_TK", "HRM_middle_v1_TK", "HRM_ring_v1_TK", "HRM_pinky_v1_TK"];
const lines = (run: { report: { lines: { text: string }[] } | null }) => run.report?.lines.map(({ text }) => text);

describe("Home-row mods removal, then Home-row mods", () => {
  it("takes them and their finger profiles off, and puts both back with the keys as TailorKey has them", async () => {
    await withTailorKey(async (io, state, env) => {
      const original = state().want.layers;
      const removed = await io.runFlow(flows.hrm_remove, {}, env);
      expect(removed).toMatchObject({ ok: true, message: "Home-row mods are gone. Your layers type plain letters again." });
      expect(lines(removed)?.slice(0, 2)).toEqual([
        "Turned 8 home-row mod keys back into plain keys on 1 layer: Base",
        "Removed 4 per-finger timing profiles that home-row mods used: HRM_index_v1_TK, HRM_middle_v1_TK, HRM_ring_v1_TK, HRM_pinky_v1_TK",
      ]);
      for (const name of FINGER_PROFILES) expect(profile(state(), name)).toBeUndefined();
      expect(profile(state(), "autoshift_v1_TK")).toBeDefined();
      expect(home(state(), 0)).toEqual(["A", "S", "D", "F", "J", "K", "L", "Semicolon"].map(key));
      // The Autoshift layer's keys hold Shift as a key, not a modifier: left alone.
      expect(state().want.layers[2]).toEqual(original[2]);

      const created = await io.runFlow(flows.hrm_create, { mod_preset: "GACS" }, env);
      expect(created).toMatchObject({ ok: true, message: "Home-row mods are ready on your base layer's home row." });
      expect(lines(created)).toEqual([
        "Put home-row mods on all 8 home-row keys of your base layer",
        "Added 4 timing profiles, one for each finger, that make the bilateral behavior work",
      ]);
      expect(state().want.layers).toEqual(original);
      expect(state().history.past).toHaveLength(2);
    });
  });

  it("finds nothing to do on a home row that has them, and swaps pinky and middle for macOS", async () => {
    await withTailorKey(async (io, state, env) => {
      expect(await io.runFlow(flows.hrm_create, { mod_preset: "GACS" }, env)).toMatchObject({
        ok: true,
        message: "Nothing was changed: your home row already has these home-row mods.",
      });
      expect(await io.runFlow(flows.hrm_create, { mod_preset: "CAGS" }, env)).toMatchObject({ ok: true });
      const held = home(state(), 0).map((action) => {
        const hold = typeof action === "object" && "TapHold" in action ? action.TapHold[1] : null;
        const mods = typeof hold === "object" && hold !== null && "Modifier" in hold ? hold.Modifier : {};
        return Object.entries(mods).find(([, on]) => on)?.[0];
      });
      expect(held).toEqual(["left_ctrl", "left_alt", "left_gui", "left_shift", "right_shift", "right_gui", "left_alt", "right_ctrl"]);
    });
  });
});

describe("Home-row mods on a layout without their profiles", () => {
  it("keeps a finger profile another key still uses, and removes profiles left behind without their keys", async () => {
    await withTailorKey(async (io, state, env) => {
      const index = profile(state(), "HRM_index_v1_TK")!.index;
      // A Shift-on-hold Z on the bottom row that uses the index finger's profile.
      const shift = { left_ctrl: false, left_shift: true, left_alt: false, left_gui: false, right_ctrl: false, right_shift: false, right_alt: false, right_gui: false };
      const z = { TapHold: [{ Key: { Hid: "Z" } }, { Modifier: shift }, index] } as KeyAction;
      expect(await io.apply("set_keys", { keys: [{ layer: 0, row: 4, col: 1, action: z }] })).toMatchObject({ ok: true });
      const removed = await io.runFlow(flows.hrm_remove, {}, env);
      expect(lines(removed)).toContain("Kept HRM_index_v1_TK: other keys still use it");
      expect(profile(state(), "HRM_index_v1_TK")).toBeDefined();
      expect(FINGER_PROFILES.slice(1).map((name) => profile(state(), name))).toEqual([undefined, undefined, undefined]);
      expect(await io.runFlow(flows.hrm_remove, {}, env)).toMatchObject({ message: "Nothing was changed: no home-row mods were found in this layout." });
    });
    await withTailorKey(async (io, _state, env) => {
      // The keys made plain by hand: only the profiles are left.
      const plain = HOME.map((col, i) => ({ layer: 0, row: 3, col, action: key(["A", "S", "D", "F", "J", "K", "L", "Semicolon"][i]) }));
      expect(await io.apply("set_keys", { keys: plain })).toMatchObject({ ok: true });
      const removed = await io.runFlow(flows.hrm_remove, {}, env);
      expect(lines(removed)?.slice(0, 2)).toEqual([
        "No home-row mod keys were left to turn back into plain keys",
        "Removed 4 per-finger timing profiles that home-row mods used: HRM_index_v1_TK, HRM_middle_v1_TK, HRM_ring_v1_TK, HRM_pinky_v1_TK",
      ]);
    });
  });

  it("adds the four finger profiles and uses them in the same run", async () => {
    await withTailorKey(async (io, state, env) => {
      await io.runFlow(flows.hrm_remove, {}, env);
      const run = await io.runFlow(flows.hrm_create, { mod_preset: "GACS" }, env);
      expect(lines(run)?.[1]).toBe("Added 4 timing profiles, one for each finger, that make the bilateral behavior work");
      const pinky = profile(state(), "HRM_pinky_v1_TK")!;
      expect(pinky.profile).toMatchObject({ hold_timeout_ms: 150, quick_tap_timeout_ms: 160, prior_idle_time_ms: 120, unilateral_tap: false, opposite_hand_hold: true, mode: "PermissiveHold" });
      expect((home(state(), 0)[0] as { TapHold: unknown[] }).TapHold[2]).toBe(pinky.index);
    });
  });
});

describe("Home-row mods: best-practice tuning", () => {
  it("sets every finger's timing to the chosen level, and nudges", async () => {
    await withTailorKey(async (io, state, env) => {
      const run = await io.runFlow(flows.hrm_timing, { preset: "3", nudge_ms: 20 }, env);
      expect(run).toMatchObject({ ok: true, message: "Timing updated." });
      expect(lines(run)).toEqual(["Updated the timing of 6 of 6 home-row timing profiles", "Nudged the hold timeout by 20 ms (slower)"]);
      expect(profile(state(), "HRM_index_v1_TK")!.profile).toMatchObject({ hold_timeout_ms: 350, quick_tap_timeout_ms: 450, prior_idle_time_ms: 180, mode: "PermissiveHold", unilateral_tap: false, opposite_hand_hold: true });
      expect(profile(state(), "autoshift_v1_TK")!.profile.hold_timeout_ms).toBe(180);
      expect(state().history.past).toHaveLength(1);
    });
  });
});

describe("Autoshift", () => {
  it("finds nothing to do on TailorKey, and says when there is no room for its layer", async () => {
    await withTailorKey(async (io, _state, env) => {
      expect(await io.runFlow(flows.autoshift, {}, env)).toMatchObject({ ok: true, message: "Nothing was changed: the Autoshift layer already matches your base layer." });
      // Its own Autoshift layer renamed, there is no room for a new one.
      expect(await io.renameLayer(2, "Old Autoshift")).toMatchObject({ ok: true });
      for (let spare = 9; spare < 16; spare++) expect(await io.apply("add_layer", { name: `Spare ${spare}`, after: 0 })).toMatchObject({ ok: true });
      expect(await io.runFlow(flows.autoshift, {}, env)).toMatchObject({
        ok: false,
        message: "Every one of your 16 layers is in use, so there is no room for an Autoshift layer. Delete a layer you do not use, then run this again.",
      });

    });
  });
});

describe("Autoshift on a layout without it", () => {
  it("adds the layer after the Typing layer, then the profile, then the keys, which name the profile", async () => {
    const shift = { left_ctrl: false, left_shift: true, left_alt: false, left_gui: false, right_ctrl: false, right_shift: false, right_alt: false, right_gui: false };
    const keys = (row: KeyAction[]) => [row];
    const view = {
      keyboard: null,
      board: { id: null, name: "Plain 4", keys: 4, groups: {}, capabilities: [], extras: [] },
      rows: 1, cols: 4, default_layer: 0, max_layers: 4, profiles: [], combo_count: 0,
      layers: [
        { index: 0, name: "Base", keys: keys([key("A"), key("Kc1"), key("Space"), { TapHold: [{ Key: { Hid: "F" } }, { Modifier: shift }, 0] } as KeyAction]) },
        { index: 1, name: "Typing", keys: keys(["Transparent", "Transparent", "Transparent", "Transparent"]) },
      ],
    };
    const { program, lineOffset } = flowProgram(flows.autoshift.choices, {}, flows.autoshift.script);
    const ran = await nodeJq.run(view, program, { lineOffset, timeoutMs: 0 });
    const output = readFlowOutput(ran.ok ? ran.output : null);
    if (!output.ok) throw new Error(ran.ok ? output.message : ran.message);
    const autoshift = (hid: string) => ({ TapHold: [{ Key: { Hid: hid } }, { KeyWithModifier: [hid, shift] }, "autoshift_v1_TK"] });
    expect(output.calls).toEqual([
      { name: "add_layer", input: { name: "Autoshift", after: 1 } },
      { name: "set_timing_profile", input: { name: "autoshift_v1_TK", timing: { hold_timeout_ms: 180, quick_tap_timeout_ms: 200, enable_flow_tap: false, mode: "TapUnlessInterrupted" } } },
      { name: "set_keys", input: { keys: [
        { layer: 2, row: 0, col: 0, action: autoshift("A") },
        { layer: 2, row: 0, col: 1, action: autoshift("Kc1") },
        { layer: 2, row: 0, col: 2, action: "Transparent" },
        { layer: 2, row: 0, col: 3, action: autoshift("F") },
      ] } },
    ]);
  });
});
