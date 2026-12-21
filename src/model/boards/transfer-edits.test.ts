import { describe, expect, it } from "vitest";
import { at, transferMap } from "./transfer";
import { mappingFromJson, mappingToJson, sameMapping, withKeyMoved } from "./transfer-edits";

const builtIn = transferMap("glove80");

describe("a key mapping the person edits", () => {
  it("sends a key to another place, taking the place from the key that held it", () => {
    // Glove80 r3c1 goes to Go60 r2c1; send r3c2 there instead.
    const moved = withKeyMoved(builtIn, "3,2", "2,1");
    expect(at(moved.get("3,2")!)).toBe("2,1");
    expect(moved.has("3,1")).toBe(false);
    expect(builtIn.get("3,1")).toEqual({ row: 2, col: 1 });
    expect(new Set([...moved.values()].map(at)).size).toBe(moved.size);
  });

  it("leaves a key out, and puts one in a free place", () => {
    const out = withKeyMoved(builtIn, "3,1", null);
    expect(out.has("3,1")).toBe(false);
    expect(out.size).toBe(builtIn.size - 1);
    const back = withKeyMoved(out, "3,1", "2,1");
    expect(sameMapping(back, builtIn)).toBe(true);
  });

  it("is kept as JSON and read back; anything that does not fit the boards reads as nothing", () => {
    const edited = withKeyMoved(builtIn, "3,2", "2,1");
    expect(sameMapping(mappingFromJson(mappingToJson(edited), "glove80", "go60")!, edited)).toBe(true);
    expect(mappingFromJson(null, "glove80", "go60")).toBeNull();
    expect(mappingFromJson("", "glove80", "go60")).toBeNull();
    expect(mappingFromJson("not json", "glove80", "go60")).toBeNull();
    expect(mappingFromJson('[["9,9","2,1"]]', "glove80", "go60")).toBeNull();
    expect(mappingFromJson('[["3,1","9,9"]]', "glove80", "go60")).toBeNull();
    expect(mappingFromJson('[["3,1","2,1"],["3,2","2,1"]]', "glove80", "go60")).toBeNull();
  });
});
