// Key decorations (ADR 0094) are a layout note: one Undo step each, nothing
// sent to the keyboard, and they go with their layer when layers are moved or
// deleted.

import { describe, expect, it } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { withTestWorkbench } from "../test/harness";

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
      io.setDecorations({ "0.3": { background: "#ffecb3", label: "Esc" } });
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
      io.setDecorations({ "1.0": { label: "one" }, "2.5": { label: "two" }, "3.1": { label: "three" } });
      expect(await io.moveLayer(1, 2)).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual({ "2.0": { label: "one" }, "1.5": { label: "two" }, "3.1": { label: "three" } });
      await io.travel("undo");
      expect(state().notes.decorations).toEqual({ "1.0": { label: "one" }, "2.5": { label: "two" }, "3.1": { label: "three" } });
      expect(await io.deleteLayer(1)).toMatchObject({ ok: true });
      expect(state().notes.decorations).toEqual({ "1.5": { label: "two" }, "2.1": { label: "three" } });
    });
  });
});
