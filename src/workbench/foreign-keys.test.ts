// Keys a keyboard would take for others never reach it, from any route: the
// fork's own on standard RMK, a key only standard RMK knows on the fork
// (sync/foreign-keys.ts). The rest of the change goes on, and the answer names them.

import { describe, expect, it } from "vitest";
import { emptyMorse } from "../model/slots";
import { serializeKeyClip } from "../model/clip";
import type { KeyAction, MacroOp } from "../model/wire";
import { copyKeys } from "../operations";
import { readFlowFile } from "../operations/flows";
import { glove80Board } from "../session/mock/glove80";
import { hid } from "../session/mock/spec";
import { onStandardRmk } from "../session/mock/standard-rmk";
import { standard42Board } from "../session/mock/standard42";
import { knownImage, patchBetween } from "../sync";
import { nodeJq } from "../test/jq";
import { withTestWorkbench, type TestWorkbench } from "../test/harness";
import type { KeptDraft } from "./draft/changes";
import { importLayoutFile } from "./import-file";
import { renderSave } from "./save-file";

const USB: KeyAction = { Single: { KeyboardControl: "OutputUsb" } };
const LAYER_MOD_TAP: KeyAction = { LayerModTap: [1, "LAlt", "Tab"] };
const STICKY: KeyAction = { Unknown: [2, "LAlt", "A"] };
const glove80OnStandard = onStandardRmk({ ...glove80Board, initialDefaultLayer: 0 });
const importing = (bench: TestWorkbench, text: string) => importLayoutFile({ bundle: bench.bundle, state: bench.state, io: bench.io }, text);
const save = async (bench: TestWorkbench) => (await renderSave(bench.bundle, bench.state(), "toml", { name: "keys" })).text;
const keysOf = async (bench: TestWorkbench, layer: number) => (await bench.session.keymap.readAll())[layer].actions;

describe("a key only the fork knows, on standard RMK", () => {
  it("is left out of an import, which names it; the rest is imported and sent", async () => {
    let text = "";
    // A file with no lights, which a keyboard without them would have to skip.
    await withTestWorkbench({ ...glove80Board, initialDefaultLayer: 0, capabilities: { ...glove80Board.capabilities, lighting_enabled: false } }, { mode: "draft" }, async (bench) => {
      await bench.io.writeKeys([
        { layer: 0, row: 2, col: 1, action: USB },
        { layer: 0, row: 2, col: 2, action: hid("F5") },
        { layer: 0, row: 2, col: 3, action: LAYER_MOD_TAP },
      ]);
      text = await save(bench);
    });
    await withTestWorkbench(glove80OnStandard, { mode: "draft" }, async (bench) => {
      const before = bench.state().want.layers[0];
      const imported = await importing(bench, text);
      if (!imported.ok) throw new Error(imported.message);
      const skipped = imported.layout.skipped.join("\n");
      expect(skipped).toMatch(/typing over USB \(layer 0, r2 c1\)/);
      expect(skipped).toMatch(/a layer with a modifier when held \(layer 0, r2 c3\)/);
      const now = bench.state().want.layers[0];
      expect([now[29], now[30], now[31]]).toEqual([before[29], hid("F5"), before[31]]);
      expect(await bench.io.applyBatch()).toEqual({ ok: true, went: "keyboard" });
      expect((await keysOf(bench, 0))[30]).toEqual(hid("F5"));
      expect(imported.layout.changedKeys).toBe(1);
    });
  });

  it("is left out of a paste", async () => {
    await withTestWorkbench(standard42Board, { mode: "draft" }, async (bench) => {
      const layers = [[USB, hid("F5"), ...bench.state().want.layers[0].slice(2)]];
      const clip = copyKeys({ ...bench.state().want, layers }, { board: null, cols: 12, labels: {} as never }, 0, [{ row: 0, col: 0 }, { row: 0, col: 1 }]);
      const pasted = await bench.io.apply("paste_keys", { layer: 0, row: 1, col: 0, text: serializeKeyClip(clip) });
      expect(pasted).toMatchObject({ ok: true, notes: [expect.stringContaining("typing over USB (layer 0, r1 c0)")] });
      expect(bench.state().want.layers[0].slice(12, 14)).toEqual([hid("LCtrl"), hid("F5")]);
    });
  });

  it("is left out of a Flow and of a call, and Live sends the rest", async () => {
    const read = readFlowFile(
      `runs_on = "glide4rmk"\nuid = "two_keys"\ntitle = "Two keys"\nscript = '''\n{operations: [{name: "set_keys", input: {keys: [{layer: 0, row: 0, col: 1, action: {Single: {KeyboardControl: "OutputUsb"}}}, {layer: 0, row: 0, col: 2, action: {Single: {Key: {Hid: "F5"}}}}]}}], report: {message: "Done."}}\n'''\n`,
      "shared/test.flows",
    );
    if (!read.ok) throw new Error(read.message);
    await withTestWorkbench(standard42Board, { mode: "live" }, async (bench) => {
      const run = await bench.io.runFlow(read.flow, {}, { jq: nodeJq, board: { id: null, cols: 12 }, has: () => true });
      expect(run).toMatchObject({ ok: true });
      expect(run.report?.lines.map(({ text }) => text).join()).toContain("typing over USB (layer 0, r0 c1)");
      expect((await keysOf(bench, 0)).slice(1, 3)).toEqual([hid("Q"), hid("F5")]);
    });
  });

  it.each(["draft", "live"] as const)("alone is refused in %s, and says why", async (mode) => {
    await withTestWorkbench(standard42Board, { mode }, async (bench) => {
      expect(await bench.io.setKey(0, 0, 1, LAYER_MOD_TAP)).toMatchObject({ ok: false, reason: "unsupported", message: expect.stringContaining("a layer with a modifier when held") });
      const pattern = { ...emptyMorse(), actions: [[2, { KeyboardControl: "OutputUsb" }]] };
      expect(await bench.io.setSlot("morse", 0, pattern as never)).toMatchObject({ ok: false, message: expect.stringContaining("tap pattern 0") });
      expect(bench.state().want).toEqual(bench.state().base);
    });
  });

  it("is dropped from a draft kept when the keyboard ran the fork", async () => {
    await withTestWorkbench(standard42Board, { mode: "draft" }, async (bench) => {
      const kept: KeptDraft = {
        version: 2,
        size: 2,
        changes: [
          { item: { kind: "key", layer: 0, offset: 1 }, before: hid("Q"), after: USB },
          { item: { kind: "key", layer: 0, offset: 2 }, before: hid("W"), after: hid("F5") },
        ],
      };
      expect(await bench.io.restoreDraft(kept)).toMatchObject({ ok: true, notes: [expect.stringContaining("layer 0, r0 c1")] });
      expect(await bench.io.applyBatch()).toMatchObject({ ok: true });
      expect((await keysOf(bench, 0)).slice(1, 3)).toEqual([hid("Q"), hid("F5")]);
    });
  });

  it("is written on a keyboard that has it", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      expect(await bench.io.setKey(0, 2, 1, LAYER_MOD_TAP)).toEqual({ ok: true, went: "draft" });
      expect(await bench.io.applyBatch()).toMatchObject({ ok: true });
      expect((await keysOf(bench, 0))[29]).toEqual(LAYER_MOD_TAP);
    });
  });
});

describe("a macro only the fork can run", () => {
  it("stays as it was; the other macros change", async () => {
    await withTestWorkbench(standard42Board, { mode: "draft" }, async (bench) => {
      const { want } = bench.state();
      const typed: MacroOp[] = [{ Tap: { Key: { Hid: "A" } } }];
      const after = { ...want, macroOps: [typed, [{ Tap: { KeyboardControl: "OutputUsb" } }]] as MacroOp[][] };
      const { value, left } = knownImage(after, patchBetween(want, after), 12, false);
      expect(value.macroOps).toEqual([typed]);
      expect(left).toEqual(["typing over USB (macro 1)"]);
    });
  });
});

describe("a key read from standard RMK that GLIDE4RMK does not know", () => {
  it("stays as it is when its row is sent", async () => {
    await withTestWorkbench(standard42Board, { mode: "draft" }, async (bench) => {
      expect(bench.state().want.layers[1][12]).toEqual(STICKY);
      await bench.io.setKey(1, 1, 1, hid("F5"));
      expect(await bench.io.applyBatch()).toMatchObject({ ok: true });
      expect((await keysOf(bench, 1)).slice(12, 14)).toEqual([STICKY, hid("F5")]);
    });
  });

  it("is not in a saved file, and Guard names it", async () => {
    const layers = structuredClone(glove80OnStandard.defaultLayers);
    layers[0][30] = STICKY;
    await withTestWorkbench({ ...glove80OnStandard, defaultLayers: layers }, { mode: "draft" }, async (bench) => {
      const { text, check } = await renderSave(bench.bundle, bench.state(), "toml", { name: "keys" });
      expect(text).not.toMatch(/Unknown|LayerModTap|LMT/);
      expect(check).toMatchObject({ ok: false, opens: true });
      expect((check as { differences: string[] }).differences.join()).toContain("key r2,c2 is not in the file: GLIDE4RMK does not know this key");
    });
  });

  it("does not land on a keyboard of another kind", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async (bench) => {
      expect(await bench.io.setKey(0, 2, 1, STICKY)).toMatchObject({ ok: false, reason: "unsupported" });
    });
  });
});
