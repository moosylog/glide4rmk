// A keyboard on standard RMK (session/mock/standard-rmk.ts): it opens, a key is
// changed and sent, and what it would not tell is never written nor saved.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComboDefinition } from "../model/wire";
import { mockProvider, type BoardSpec } from "../session/mock/board";
import { glove80Board } from "../session/mock/glove80";
import { hid } from "../session/mock/spec";
import { onStandardRmk } from "../session/mock/standard-rmk";
import { standard42Board } from "../session/mock/standard42";
import { fixtureText, openTestWorkbench, withTestWorkbench, type TestWorkbench } from "../test/harness";
import { layout } from "../test/image";
import { planSync } from "../sync";
import { runContract } from "../session/contract";
import { openOfflineDocument } from "../session/offline/document";
import { importLayoutFile } from "./import-file";
import { renderSave } from "./save-file";
import type { KeptDraft } from "./draft/changes";

const COMBO: ComboDefinition = { Actions: { actions: [hid("A"), hid("B")], output: hid("Escape"), layers: 1 } };
/** Two combos, as a layout file has them. */
const COMBO_TOML = fixtureText("tailorkey").split(/^(?=\[\[)/m).filter((block) => block.startsWith("[[combo]]")).slice(0, 2).join("");
/** The board whose layout can be saved, on standard RMK, as it opens. */
const glove80OnStandard: BoardSpec = onStandardRmk({ ...glove80Board, initialDefaultLayer: 0 });

const save = (bench: TestWorkbench, format: "toml" | "moergo-json" = "toml") => renderSave(bench.bundle, bench.state(), format, { name: "standard" });

/** The combos the simulated keyboard stores, which it never tells. */
const storedCombos = (bench: TestWorkbench) =>
  structuredClone((bench.session as unknown as { tables: { comboTable: ComboDefinition[] } }).tables.comboTable);

describe.each([
  ["the simulated split", standard42Board],
  ["a Glove80", glove80OnStandard],
])("standard RMK on %s", (_name, board) => {
  let bench: TestWorkbench;
  beforeEach(async () => {
    bench = await openTestWorkbench(board, { mode: "draft" });
  });
  afterEach(() => bench.close());

  it("opens with nothing counted as a failed read", () => {
    expect(bench.bundle.incompleteReads).toEqual([]);
    expect(bench.state().want.combos).toEqual([]);
    expect(bench.state().want.layers).toHaveLength(board.capabilities.num_layers);
  });

  it("has no combos, layer names or keys of the fork's to offer, and has the rest", () => {
    for (const id of ["combos", "keys.extended", "behaviors.profiles", "lighting.state", "pointing"] as const) expect(bench.capabilities.has(id), id).toBe(false);
    for (const id of ["behaviors.morse", "behaviors.forks", "behaviors.macros", "bluetooth", "split"] as const) expect(bench.capabilities.has(id), id).toBe(true);
  });

  it("sends a changed key, and never touches its combos", async () => {
    const before = storedCombos(bench);
    const set = vi.spyOn(bench.session.combos, "set");
    expect((await bench.io.setKey(0, 0, 1, hid("F5"))).ok).toBe(true);
    expect(await bench.io.applyBatch()).toMatchObject({ ok: true });
    expect((await bench.session.keymap.readAll())[0].actions[1]).toEqual(hid("F5"));
    expect(set).not.toHaveBeenCalled();
    expect(storedCombos(bench)).toEqual(before);
    expect(bench.state().want).toEqual(bench.state().base);
  });

  it("keeps the session contract", async () => {
    const results = await runContract(bench.session, { writes: true });
    expect(results.filter(({ outcome }) => outcome === "broken")).toEqual([]);
  });
});

describe("what standard RMK does not tell", () => {
  it("is not in the file, says nothing there, and the file opens again as the same layout", async () => {
    await withTestWorkbench(glove80OnStandard, { mode: "draft" }, async (bench) => {
      expect((await bench.io.setKey(0, 2, 2, hid("F5"))).ok).toBe(true);
      const { text, check } = await save(bench);
      // The file's format holds the timings only with the behavior options, which standard RMK has none of: Guard says so.
      expect(check).toEqual({ ok: false, opens: true, differences: ["The behavior timing is not in the file"] });
      expect(text).not.toMatch(/combo\]|auto_mouse/);
      await withTestWorkbench(openOfflineDocument(text).session, { mode: "draft" }, async (file) => {
        expect(file.state().want.layers.slice(0, bench.state().want.layers.length)).toEqual(bench.state().want.layers);
        expect(file.state().want.morse).toEqual(bench.state().want.morse);
        expect(file.state().want.combos.every((combo) => "Actions" in combo && combo.Actions.actions.length === 0)).toBe(true);
      });
    });
  });

  it("leaves another keyboard's combos and layer names alone when that file is put on it", async () => {
    let text = "";
    await withTestWorkbench(glove80OnStandard, { mode: "draft" }, async (bench) => {
      ({ text } = await save(bench));
    });
    await withTestWorkbench({ ...glove80Board, seedCombos: [COMBO] }, { mode: "draft" }, async (bench) => {
      const { combos, autoMouseLayers } = bench.state().base;
      expect(await importLayoutFile({ bundle: bench.bundle, state: bench.state, io: bench.io }, text)).toMatchObject({ ok: true });
      expect(bench.state().want.combos).toEqual(combos);
      expect(bench.state().want.autoMouseLayers).toEqual(autoMouseLayers);
    });
  });

  it("is left out of an import, which says so", async () => {
    await withTestWorkbench(glove80OnStandard, { mode: "draft" }, async (bench) => {
      const imported = await importLayoutFile({ bundle: bench.bundle, state: bench.state, io: bench.io }, `${fixtureText("plain")}\n${COMBO_TOML}`);
      if (!imported.ok) throw new Error(imported.message);
      expect(imported.layout.skipped).toContain("combos (unsupported by this keyboard)");
      expect(bench.state().want.combos).toEqual([]);
    });
  });

  it("is dropped from a draft kept when the keyboard ran other firmware", async () => {
    await withTestWorkbench(standard42Board, { mode: "draft" }, async (bench) => {
      const set = vi.spyOn(bench.session.combos, "set");
      const kept: KeptDraft = {
        version: 2,
        size: 2,
        changes: [
          { item: { kind: "slot", table: "combos", index: 0 }, before: undefined, after: COMBO },
          { item: { kind: "key", layer: 0, offset: 1 }, before: hid("Q"), after: hid("F5") },
        ],
      };
      expect(await bench.io.restoreDraft(kept)).toMatchObject({ ok: true });
      expect(bench.state().want.combos).toEqual([]);
      expect(await bench.io.applyBatch()).toMatchObject({ ok: true });
      expect(set).not.toHaveBeenCalled();
      expect((await bench.session.keymap.readAll())[0].actions[1]).toEqual(hid("F5"));
    });
  });

  it("is never planned to be written, whatever is wanted", () => {
    const from = { ...layout().build(), combos: [] };
    expect(planSync(from, { ...from, combos: [COMBO] }, 1)).toEqual([]);
  });
});

describe("a combo read that fails", () => {
  it("still counts as a broken read: no Save, and no Send", async () => {
    const session = await mockProvider(glove80Board).connect();
    vi.spyOn(session.combos, "readAll").mockRejectedValue(new Error("read interrupted"));
    await withTestWorkbench(session, { mode: "draft" }, async (bench) => {
      expect(bench.bundle.incompleteReads).toEqual(["combos: read interrupted"]);
      await expect(save(bench)).rejects.toThrow("combos: read interrupted");
      expect(bench.capabilities.has("combos")).toBe(true);
      await bench.io.setKey(0, 2, 2, hid("F5"));
      expect(await bench.io.applyBatch()).toMatchObject({ ok: false });
      expect((await bench.session.keymap.readAll())[0].actions).toEqual(bench.state().base.layers[0]);
    });
  });
});
