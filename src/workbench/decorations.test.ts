// Key decorations (ADR 0094) are a layout note: one Undo step each, nothing
// sent to the keyboard, and they go with their layer when layers are moved or
// deleted.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench, type TestWorkbench } from "../test/harness";
import { draftGroups, type KeptDraft } from "./draft/changes";
import type { WorkbenchIo } from "./io";
import type { WorkbenchStorage } from "./keeping";
import type { WorkbenchState } from "./state";

const board = {
  ...glove80Board,
  defaultLayers: glove80Board.defaultLayers.map((layer) => layer.map(() => "No" as const)),
  initialDefaultLayer: 0,
  seedCombos: [], seedMorse: [], seedForks: [],
  seedScenes: [], compiledScenes: [], conditionalScenes: [], seedRuntimeConditionalScenes: [],
};

describe("key decorations", () => {
  it("are one Undo step each and are not sent", async () => {
    await withTestWorkbench(board, { mode: "live" }, async ({ io, state, dispatched }) => {
      const sent = dispatched.length;
      io.setNotes({ decorations: { "0.3": { background: "#ffecb3", label: "Esc" } } });
      expect(dispatched.slice(sent).map(({ type }) => type)).toEqual(["notesSet"]);
      expect(state().notes.decorations).toEqual({ "0.3": { background: "#ffecb3", label: "Esc" } });
      expect(state().history.past).toHaveLength(1);
      expect(state().basedOn).toEqual([]);
      await io.travel("undo");
      expect(state().notes.decorations).toEqual({});
      await io.travel("redo");
      expect(state().notes.decorations).toEqual({ "0.3": { background: "#ffecb3", label: "Esc" } });
    });
  });

  it("go with their layer when it moves, and are gone with a deleted layer", async () => {
    await withTestWorkbench(board, { mode: "live" }, async ({ io, state }) => {
      io.setNotes({ decorations: { "1.0": { label: "one" }, "2.5": { label: "two" }, "3.1": { label: "three" } } });
      expect(await io.moveLayer(1, 2)).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual({ "2.0": { label: "one" }, "1.5": { label: "two" }, "3.1": { label: "three" } });
      await io.travel("undo");
      expect(state().notes.decorations).toEqual({ "1.0": { label: "one" }, "2.5": { label: "two" }, "3.1": { label: "three" } });
      expect(await io.deleteLayer(1)).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual({ "1.5": { label: "two" }, "2.1": { label: "three" } });
    });
  });

  const marked = { "1.0": { label: "one" }, "2.5": { label: "two" }, "3.1": { label: "three" } };

  it.each([
    ["Discard", (io: WorkbenchIo) => io.discard()],
    ["discarding the layers group", (io: WorkbenchIo, state: () => WorkbenchState) => io.discard(draftGroups(state()).find(({ area }) => area === "layers")!)],
  ])("go back with their layer on %s after a drafted move", async (_, discard) => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state }) => {
      io.setNotes({ decorations: marked });
      expect(await io.moveLayer(1, 2)).toMatchObject({ ok: true });
      expect(await discard(io, state)).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual(marked);
      await io.travel("undo");
      expect(state().notes.decorations).toEqual({ "2.0": { label: "one" }, "1.5": { label: "two" }, "3.1": { label: "three" } });
    });
  });

  const move = (io: WorkbenchIo) => io.moveLayer(1, 2);
  const remove = (io: WorkbenchIo) => io.deleteLayer(1);

  it("come back with a deleted layer on Discard, also one renamed before it went", async () => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state }) => {
      io.setNotes({ decorations: marked });
      expect(await io.renameLayer(1, "Other")).toMatchObject({ ok: true });
      expect(await remove(io)).toMatchObject({ ok: true });
      expect(await io.discard()).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual(marked);
      await io.travel("undo");
      expect(state().notes.decorations).toEqual({ "1.5": { label: "two" }, "2.1": { label: "three" } });
    });
  });

  it("come back with a deleted layer on discarding the layers group", async () => {
    await withTestWorkbench(board, { mode: "draft" }, async ({ io, state }) => {
      io.setNotes({ decorations: marked });
      expect(await remove(io)).toMatchObject({ ok: true });
      expect(await io.discard(draftGroups(state()).find(({ area }) => area === "layers")!)).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual(marked);
    });
  });

  it("come back when a kept draft that deleted their layer is forgotten", async () => {
    await reopened(remove, async ({ io, state }, kept) => {
      io.forgetDraft(kept);
      expect(state().notes.decorations).toEqual(marked);
    });
  });

  it("come back on Discard after that kept draft is restored", async () => {
    await reopened(remove, async ({ io, state }, kept) => {
      expect(await io.restoreDraft(kept)).toMatchObject({ ok: true });
      await io.discard();
      expect(state().notes.decorations).toEqual(marked);
    });
  });

  /** A first visit that drafts a layer change, then a second one with what it kept. */
  async function reopened(
    change: (io: WorkbenchIo) => Promise<unknown>,
    check: (bench: TestWorkbench, kept: KeptDraft) => Promise<void>,
  ) {
    const kept = new Map<string, string>();
    const storage: WorkbenchStorage = { read: (kind) => kept.get(kind) ?? null, write: (kind, _serial, value) => void kept.set(kind, value) };
    await withTestWorkbench(board, { mode: "draft", storage }, async ({ io, host }) => {
      io.setNotes({ decorations: marked });
      expect(await change(io)).toMatchObject({ ok: true });
      host.end();
    });
    await withTestWorkbench(board, { mode: "draft", storage }, (bench) => check(bench, bench.host.keeping.earlier()!));
  }

  it("go back with their layer when a kept draft that moved it is forgotten", async () => {
    await reopened(move, async ({ io, state }, kept) => {
      io.forgetDraft(kept);
      expect(state().notes.decorations).toEqual(marked);
      expect(state().history.past).toEqual([]);
    });
  });

  it("stay with their layer when that kept draft is restored, and go back on Discard", async () => {
    await reopened(move, async ({ io, state }, kept) => {
      expect(await io.restoreDraft(kept)).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual({ "2.0": { label: "one" }, "1.5": { label: "two" }, "3.1": { label: "three" } });
      await io.discard();
      expect(state().notes.decorations).toEqual(marked);
    });
  });
});
