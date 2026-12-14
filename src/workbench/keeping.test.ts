import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { glove80Board } from "../session/mock/glove80";
import { fixtureText, withTestWorkbench } from "../test/harness";
import { modulesFromFile } from "../config/add-ons";
import { keyGroupsFromFile } from "../config/key-groups";
import type { KeyAction } from "../model/action-types";
import type { KeptKind, WorkbenchStorage } from "./keeping";

/** A storage in memory, as a caller without a browser gives one. */
function memory(initial: Partial<Record<KeptKind, string>> = {}): WorkbenchStorage & { kept: Map<KeptKind, string> } {
  const kept = new Map(Object.entries(initial) as [KeptKind, string][]);
  return { kept, read: (kind) => kept.get(kind) ?? null, write: (kind, _serial, value) => void kept.set(kind, value) };
}
const key = (code: string) => ({ Single: { Key: { Hid: code } } }) as KeyAction;

beforeEach(() => vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] }));
afterEach(() => vi.useRealTimers());

describe("what a workbench keeps for its keyboard", () => {
  it("keeps the draft and the notes through the storage it is given, a moment after a change", async () => {
    const storage = memory();
    await withTestWorkbench(glove80Board, { mode: "draft", storage }, async ({ io, host, dispatch }) => {
      expect((await io.setKey(0, 0, 1, key("B"))).ok).toBe(true);
      dispatch({ type: "notesSet", notes: { modules: ["trackball"] } });
      expect(storage.kept.get("draft")).toBeUndefined();
      vi.advanceTimersByTime(400);
      expect(JSON.parse(storage.kept.get("draft")!)).toMatchObject({ size: 1 });
      expect(storage.kept.get("layoutModules")).toContain("trackball");
      expect(storage.kept.has("behaviorLabels")).toBe(false); // unchanged, not written
      expect(host.keeping.earlier()).toBeNull();
    });
  });

  it("reads the notes back and offers the draft from before, keeping nothing over it until settled", async () => {
    const first = memory();
    await withTestWorkbench(glove80Board, { mode: "draft", storage: first }, async ({ io, dispatch, host }) => {
      await io.setKey(0, 0, 1, key("B"));
      dispatch({ type: "notesSet", notes: { modules: ["trackball"] } });
      host.end(); // saves what waits
    });
    const saved = first.kept.get("draft")!;
    const second = memory(Object.fromEntries(first.kept));
    await withTestWorkbench(glove80Board, { mode: "draft", storage: second }, async ({ io, host, state }) => {
      expect(state().notes.modules).toEqual(["trackball"]);
      expect(host.keeping.earlier()).toMatchObject({ size: 1 });
      await io.setKey(0, 0, 2, key("C"));
      vi.advanceTimersByTime(400);
      expect(second.kept.get("draft")).toBe(saved);
      host.keeping.settleEarlier();
      await io.setKey(0, 0, 3, key("D"));
      vi.advanceTimersByTime(400);
      expect(JSON.parse(second.kept.get("draft")!)).toMatchObject({ size: 2 });
    });
  });

  it("keeps nothing without a storage, and a layout file brings its own notes", async () => {
    await withTestWorkbench({ fixture: "tailorkey" }, { mode: "draft" }, async ({ host, state }) => {
      expect(host.keeping.earlier()).toBeNull();
      const text = fixtureText("tailorkey");
      expect(state().notes.modules).toEqual(modulesFromFile(text, "toml"));
      expect(state().notes.keyGroups).toEqual(keyGroupsFromFile(text, "toml"));
    });
  });
});
