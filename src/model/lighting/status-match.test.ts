import { describe, expect, it } from "vitest";
import { lockKeyOf } from "./status-cards";

describe("a key that toggles a lock", () => {
  it("is found whether tapped or held, and nothing else is", () => {
    expect(lockKeyOf({ Single: { Key: { Hid: "CapsLock" } } })).toBe("caps_lock");
    expect(lockKeyOf({ TapHold: [{ Key: { Hid: "LockingScrollLock" } }, {}] })).toBe("scroll_lock");
    expect(lockKeyOf({ Single: { Key: { Hid: "A" } } })).toBeNull();
    expect(lockKeyOf(undefined)).toBeNull();
  });
});
