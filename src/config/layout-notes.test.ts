import { describe, expect, it } from "vitest";
import { emptyNotes, LAYOUT_NOTES, NOTE_NAMES, notesFollowing, notesIn } from "./layout-notes";

describe("the layout's notes", () => {
  it("keep the browser keys people's notes are already under", () => {
    expect(NOTE_NAMES.map((name) => LAYOUT_NOTES[name].storageKey)).toEqual([
      "rynk:behavior-labels",
      "rynk:layout-modules",
      "rynk:layout-key-groups",
      "rynk:layout-decorations",
      "rynk:layout-shelved-decorations",
    ]);
  });

  it.each(NOTE_NAMES)("%s comes back empty from nothing kept, and from what an empty one writes", (name) => {
    const note = LAYOUT_NOTES[name] as (typeof LAYOUT_NOTES)["modules"];
    expect(note.read(null)).toEqual(note.empty());
    expect(note.read(note.write(note.empty()))).toEqual(note.empty());
  });

  it("move only those kept per key with their layers, and take only what is a note", () => {
    const notes = { ...emptyNotes(), decorations: { "1.0": { label: "one" } } };
    expect(notesFollowing(notes, [1, 0])).toEqual({ decorations: { "0.0": { label: "one" } } });
    expect(notesIn({ modules: ["x"], labels: undefined, other: 1 } as never)).toEqual({ modules: ["x"] });
  });
});
