import { describe, expect, it } from "vitest";
import { inkOn, cleanDecoration, decorationAt, followLayers, readDecorations, withDecoration, writeDecorations, noDecorations } from "./decorations";

describe("key decorations", () => {
  it("keeps only the fields that say something", () => {
    expect(cleanDecoration({ background: "#fff", label: " ", icon: 3, extra: 1 })).toEqual({ background: "#fff" });
    expect(cleanDecoration({})).toBeUndefined();
    expect(cleanDecoration("x")).toBeUndefined();
  });

  it("sets and takes off one key's decoration", () => {
    const one = withDecoration(noDecorations, 1, 7, { label: "Esc" });
    expect(decorationAt(one, 1, 7)).toEqual({ label: "Esc" });
    expect(withDecoration(one, 1, 7, { label: "" })).toEqual({});
    expect(withDecoration(one, 1, 7, undefined)).toEqual({});
  });

  it("follows the layers a rewrite moves, and drops a deleted layer's", () => {
    const decorations = { "0.1": { label: "a" }, "2.5": { background: "#123" } };
    // layer 2 now sits in slot 1; layer 1 is gone; layer 0 stays
    expect(followLayers(decorations, [0, 2])).toEqual({ "0.1": { label: "a" }, "1.5": { background: "#123" } });
    // a layer copied into two slots decorates both
    expect(followLayers({ "0.1": { label: "a" } }, [0, 0])).toEqual({ "0.1": { label: "a" }, "1.1": { label: "a" } });
  });

  it("is kept as text and read back, whatever else the text holds", () => {
    const decorations = { "0.1": { label: "a", icon: "fa-x" } };
    expect(readDecorations(writeDecorations(decorations))).toEqual(decorations);
    expect(writeDecorations(noDecorations)).toBe("");
    expect(readDecorations("")).toEqual({});
    expect(readDecorations("not json")).toEqual({});
    expect(readDecorations('{"x":{"label":"a"},"1.2":{"label":""},"3.4":{"label":"b"}}')).toEqual({ "3.4": { label: "b" } });
  });

  it("picks the ink that reads on a colour", () => {
    expect(inkOn("#ffecb3")).toBe("dark");
    expect(inkOn("#fff")).toBe("dark");
    expect(inkOn("#102030")).toBe("light");
    expect(inkOn("#000")).toBe("light");
    expect(inkOn("red")).toBe("dark");
  });
});
