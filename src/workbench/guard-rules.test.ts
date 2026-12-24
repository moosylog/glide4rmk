// What Guard stops or asks about beyond layers and references, through the io,
// on every kind of board.

import { describe, expect, it } from "vitest";
import { withTestWorkbench, type TestBoard } from "../test/harness";
import { plain36Board } from "../session/mock/plain36";
import { glove80Board } from "../session/mock/glove80";
import type { ComboDefinition, MacroOp, Morse } from "../model/wire";
import { emptyMorse } from "../model/slots";
import { renderDocument, snapshotFromState } from "../config/document";
import { layersInUse, readImport } from "../config/transfer";
import { offlineGlove80Catalog } from "../session/offline/glove80";

const BOARDS: Array<[string, TestBoard]> = [
  ["a Glove80", { fixture: "plain" }],
  ["the Glove80 as sold", glove80Board],
  ["the plain 36", plain36Board],
];

const run = (macro: number) => [{ Tap: { TriggerMacro: macro } }] as MacroOp[];
const typeA = [{ Tap: { Key: { Hid: "A" } } }] as MacroOp[];

describe("Guard stops a macro that would never end", () => {
  it.each(BOARDS)("on %s", async (_, board) => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state }) => {
      expect(await io.apply("add_behavior", { kind: "macros", value: typeA })).toMatchObject({ ok: true });
      const first = state().want.macroOps!.findIndex((ops) => ops.length > 0 && JSON.stringify(ops) === JSON.stringify(typeA));
      expect(await io.apply("update_behavior", { kind: "macros", slot: first, value: run(first) })).toMatchObject({
        ok: false,
        guarded: true,
        message: "Nothing was changed: a macro would run itself and never stop",
      });
      expect(state().want.macroOps![first]).toEqual(typeA);
      // Two that run each other: the second half of the pair is what closes the loop.
      expect(await io.apply("add_behavior", { kind: "macros", value: run(first) })).toMatchObject({ ok: true });
      const second = state().want.macroOps!.findIndex((ops, i) => i !== first && JSON.stringify(ops) === JSON.stringify(run(first)));
      expect(await io.apply("update_behavior", { kind: "macros", slot: first, value: run(second) })).toMatchObject({ ok: false, guarded: true });
    });
  });
});

const plainKey = (code: string) => ({ Single: { Key: { Hid: code } } }) as never;
const comboOf = (count: number): ComboDefinition => ({
  Actions: { actions: "ABCDEFGHIJKL".slice(0, count).split("").map(plainKey), output: plainKey("Z"), layers: 0xffffffff },
});
const morseOf = (patterns: number[]) => ({ ...emptyMorse(), actions: patterns.map((pattern) => [pattern, { Key: { Hid: "A" } }]) }) as Morse;

describe("Guard stops what the keyboard cannot hold", () => {
  it.each(BOARDS)("on %s", async (_, board) => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state, bundle }) => {
      const { max_combo_keys: keys, max_patterns_per_key: patterns } = bundle.caps;
      expect(await io.setSlot("combos", 0, comboOf(keys))).toMatchObject({ ok: true });
      expect(await io.setSlot("combos", 0, comboOf(keys + 1))).toMatchObject({ ok: false, guarded: true });
      expect(await io.apply("set_combos", { combos: [{ slot: 1, combo: comboOf(keys + 1) }] })).toMatchObject({ ok: false, guarded: true });
      const many = Array.from({ length: patterns + 1 }, (_, i) => i + 2);
      expect(await io.setSlot("morse", 0, morseOf(many.slice(1)))).toMatchObject({ ok: true });
      expect(await io.setSlot("morse", 0, morseOf(many))).toMatchObject({
        ok: false,
        message: "Nothing was changed: it is more than this keyboard can hold",
      });
      expect(await io.setSlot("morse", 0, morseOf([2, 2]))).toMatchObject({ ok: false, guarded: true });
      expect(state().want.morse[0].actions).toHaveLength(patterns);
    });
  });

  it("counts a profile's name in bytes, as the keyboard does", async () => {
    await withTestWorkbench(glove80Board, { mode: "draft" }, async ({ io }) => {
      expect(await io.apply("add_behavior", { kind: "profiles", value: {} as never, name: "é".repeat(17) })).toMatchObject({ ok: false });
      expect(await io.apply("add_behavior", { kind: "profiles", value: {} as never, name: "é".repeat(16) })).toMatchObject({ ok: true });
    });
  });
});

describe("Guard asks before removing something still in use", () => {
  it.each(BOARDS)("on %s", async (_, board) => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state }) => {
      expect(await io.apply("add_behavior", { kind: "macros", value: typeA })).toMatchObject({ ok: true });
      const slot = state().want.macroOps!.findIndex((ops) => JSON.stringify(ops) === JSON.stringify(typeA));
      expect(await io.setKey(0, 0, 0, { Single: { TriggerMacro: slot } } as never)).toMatchObject({ ok: true });
      const asked = { ok: false, guarded: true, message: "Nothing was changed: it removes something still in use, and nobody was asked" };
      expect(await io.apply("delete_behavior", { kind: "macros", slot })).toMatchObject(asked);
      expect(state().want.macroOps![slot]).toEqual(typeA);
      // The screen that has asked already says so, and Guard asks no second time.
      expect(await io.apply("delete_behavior", { kind: "macros", slot }, { removing: [{ kind: "macro", index: slot }] })).toMatchObject({ ok: true });
    });
  });
});

describe("Guard stops two things of one name", () => {
  it.each(BOARDS)("on %s, combos named in one change", async (_, board) => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state }) => {
      const combos = (name: string) => [0, 1].map((slot) => ({ slot, combo: comboOf(2), name: slot === 0 ? "Esc" : name }));
      expect(await io.apply("set_combos", { combos: combos("esc") })).toMatchObject({ ok: false, message: "Nothing was changed: two would be called Esc" });
      expect(await io.apply("set_combos", { combos: combos("Tab") })).toMatchObject({ ok: true });
      // The keys stay as they are: only the name changes.
      expect(await io.apply("set_combos", { combos: [{ slot: 1, combo: state().want.combos[1], name: "Esc" }] })).toMatchObject({ ok: false, guarded: true });
      expect(state().notes.labels.combos[1].name).toBe("Tab");
    });
  });

  it("layers that came in with a file", async () => {
    await withTestWorkbench({ fixture: "plain" }, { mode: "draft" }, async ({ io, state, bundle }) => {
      const catalog = offlineGlove80Catalog();
      const file = structuredClone(layersInUse(snapshotFromState(state())));
      file.layer_names![1].name = file.layer_names![0].name;
      const text = renderDocument(file, catalog, "toml");
      const before = state().want;
      expect(await io.importLayout(readImport({ text, bundle, state: state(), catalog }))).toMatchObject({
        written: { ok: false, guarded: true },
      });
      expect(state().want).toBe(before);
    });
  });
});
