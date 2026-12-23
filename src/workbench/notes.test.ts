import { describe, expect, it } from "vitest";
import type { WorkbenchState } from "./state";
import { notesChange, notesOf, withNotes } from "./notes";
import { testState } from "../test/state";

const labels = { macros: {}, morse: { 0: { name: "Shiftdance", description: "" } }, forks: {}, profiles: {} } as unknown as WorkbenchState["notes"]["labels"];
const state = testState({ state: { notes: { labels, modules: ["lh-cirque"] } } });

describe("layout notes", () => {
  it("reads the notes off the state", () => {
    expect(notesOf(state)).toEqual({ labels, modules: ["lh-cirque"], keyGroups: {}, decorations: {}, shelvedDecorations: {} });
  });

  it("sets the notes given and keeps the rest", () => {
    const next = withNotes(state, { modules: ["cirque"] });
    expect(next.notes.modules).toEqual(["cirque"]);
    expect(next.notes.labels).toBe(labels);
    expect(withNotes(state, {})).toEqual(state);
  });

  it("says whether any note given differs", () => {
    expect(notesChange(state, undefined)).toBe(false);
    expect(notesChange(state, { modules: ["lh-cirque"] })).toBe(false);
    expect(notesChange(state, { modules: [] })).toBe(true);
    expect(notesChange(state, { labels: { ...labels, macros: { 1: { name: "Hi", description: "" } } } as typeof labels })).toBe(true);
  });
});
