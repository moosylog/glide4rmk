// One key's look, as the canvas, the print and the picture draw it.

import { describe, expect, it } from "vitest";
import type { KeyAction } from "../../../model/action-types";
import type { FaceContext } from "./keyFace";
import { keyLook } from "./keyLook";

const face: FaceContext = { os: "mac", bleProfiles: 0 };
const base = { morse: [], face, shifted: true };
const A = { Single: { Key: { Hid: "A" } } } as KeyAction;

describe("a key's look", () => {
  it("is what the key does when nothing was given", () => {
    const look = keyLook({ ...base, action: A });
    expect(look.glyph.text).toBe("A");
    expect(look.appearance).toBeUndefined();
  });

  it("takes the given label, picture and colour over it, with the ink that reads", () => {
    const look = keyLook({ ...base, action: A, decoration: { label: "Go", icon: "fa-angle-double-up", background: "#ffecb3" } });
    expect(look.glyph.text).toBe("Go");
    expect(look.glyph.face).toEqual([{ icon: "fa-angle-double-up" }]);
    expect(look.appearance).toEqual({ background: "#ffecb3", ink: "var(--color-ink-on-light)" });
    expect(keyLook({ ...base, action: A, decoration: { background: "#102030" } }).appearance?.ink).toBe("var(--color-ink-on-dark)");
    expect(keyLook({ ...base, action: A, decoration: { color: "#f5d90a" } }).appearance).toEqual({ ink: "#f5d90a" });
  });

  it("keeps a picture nobody has out of the face, and shows the board's label for an unbound place", () => {
    expect(keyLook({ ...base, action: A, decoration: { icon: "fa-no-such-thing" } }).glyph.face).toBeUndefined();
    const unbound = keyLook({ ...base, action: undefined, boardLabel: "Lt" });
    expect(unbound.glyph).toMatchObject({ text: "Lt", dim: true });
  });
});
