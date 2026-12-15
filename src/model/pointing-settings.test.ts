import { describe, expect, it } from "vitest";
import type { PointingConfig, PointingMode } from "./wire";
import {
  addPointingDevice,
  defaultPointingMode,
  offeredPointingKinds,
  pointingKindsUsed,
  pointingLayersToAdd,
  pointingModeOn,
  pointingOverrideLayers,
  setPointingModeOn,
  setPointingOverride,
  swapPointingDevices,
  otherPointingDevice,
  POINTING_MODE_CURSOR_REMAP,
  POINTING_MODE_KEYPAD,
  type PointingModeKind,
} from "./pointing";
import {
  POINTING_NORMAL_SPEED,
  pointingSpeed,
  pointingSpeedNumbers,
  withPointingSpeed,
  withPointingSpeedNumber,
} from "./pointing-speed";
import {
  hiddenPointingSettings,
  mouseButtonMask,
  mouseButtonOf,
  pointingButton,
  pointingDirections,
  pointingFlips,
  pointingKeys,
  pointingSummary,
  pointingTapButton,
  pointingMotion,
  pointingTap,
  pointingRowKind,
  withPointingTapButton,
  switchPointingKind,
  withPointingButton,
  withPointingDirection,
  withPointingFlip,
  withPointingKey,
} from "./pointing-settings";

const ALL: PointingModeKind[] = ["Cursor", "Scroll", "Sniper", "Caret", "Drag", "Press", "Keypad", "CursorRemap"];
const twoPads = (): PointingConfig =>
  addPointingDevice(addPointingDevice({ revision: 1, device_count: 0, devices: [], override_count: 0, overrides: [] }, 0), 1);

describe("which modes the window offers", () => {
  it("puts Keypad in the row, and lets a tap's button be chosen, only where the firmware has them", () => {
    expect(offeredPointingKinds(0, new Set())).toEqual({ row: ["Cursor", "Scroll", "Sniper", "Caret", "Drag", "Press"], tapButtons: false });
    expect(offeredPointingKinds(POINTING_MODE_KEYPAD | POINTING_MODE_CURSOR_REMAP, new Set())).toEqual({
      row: ["Cursor", "Scroll", "Sniper", "Caret", "Drag", "Press", "Keypad"],
      tapButtons: true,
    });
  });

  it("offers a mode the file uses even where the firmware does not say it has it, so nothing is lost", () => {
    const config = setPointingOverride(twoPads(), 2, 1, defaultPointingMode("CursorRemap"));
    expect(offeredPointingKinds(0, pointingKindsUsed(config)).tapButtons).toBe(true);
  });
});

describe("the layer rail", () => {
  it("lists a pad's layers of its own in order, the layers left to add, and what it does on each", () => {
    let config = setPointingModeOn(twoPads(), 0, null, defaultPointingMode("Scroll"));
    config = setPointingModeOn(config, 0, 3, defaultPointingMode("Sniper"));
    config = setPointingModeOn(config, 0, 1, defaultPointingMode("Caret"));
    config = setPointingModeOn(config, 1, 2, defaultPointingMode("Drag"));
    expect(pointingOverrideLayers(config, 0)).toEqual([1, 3]);
    expect(pointingLayersToAdd(config, 0, 4)).toEqual([0, 2]);
    expect(pointingModeOn(config, 0, 3)).toEqual(defaultPointingMode("Sniper"));
    expect(pointingModeOn(config, 0, 2)).toEqual(defaultPointingMode("Scroll"));
    expect(pointingModeOn(config, 1, 0)).toEqual(defaultPointingMode("Cursor"));
  });
});

describe("speed", () => {
  it("reads every mode's firmware default as normal, exactly", () => {
    for (const kind of ALL) expect(pointingSpeed(defaultPointingMode(kind))).toEqual({ step: POINTING_NORMAL_SPEED, exact: true });
  });

  it("sets GLIDE's steps as fractions of each mode's normal", () => {
    expect(withPointingSpeed(defaultPointingMode("Cursor"), 0)).toMatchObject({ Cursor: { multiplier_x: 1, divisor_x: 4, multiplier_y: 1, divisor_y: 4 } });
    expect(withPointingSpeed(defaultPointingMode("Scroll"), 2)).toMatchObject({ Scroll: { wheel: { multiplier: 3, divisor: 32 }, pan: { multiplier: 3, divisor: 32 } } });
    expect(withPointingSpeed(defaultPointingMode("Sniper"), 5)).toMatchObject({ Sniper: { multiplier: 1, divisor: 2 } });
    expect(withPointingSpeed(defaultPointingMode("Drag"), 6)).toMatchObject({ Drag: { cursor: { multiplier_x: 3, divisor_x: 1 } } });
    expect(withPointingSpeed(defaultPointingMode("Caret"), 1)).toMatchObject({ Caret: { threshold: 200 } });
    expect(withPointingSpeed(defaultPointingMode("Keypad"), 4)).toMatchObject({ Keypad: { threshold_x: 67, threshold_y: 67 } });
    for (const kind of ALL) for (let step = 0; step < 7; step++) expect(pointingSpeed(withPointingSpeed(defaultPointingMode(kind), step))).toEqual({ step, exact: true });
  });

  it("finds the nearest step for numbers between steps, and says they are not exact", () => {
    const mode = withPointingSpeedNumber(defaultPointingMode("Cursor"), "divisor_x", 3);
    expect(pointingSpeed(mode)).toEqual({ step: 1, exact: false }); // x at a third, y normal: about slow
  });

  it("leaves an axis turned off alone, and has no speed with every axis off", () => {
    const off = withPointingSpeedNumber(defaultPointingMode("Cursor"), "multiplier_x", 0);
    expect(withPointingSpeed(off, 5)).toMatchObject({ Cursor: { multiplier_x: 0, divisor_x: 1, multiplier_y: 2, divisor_y: 1 } });
    expect(pointingSpeed(withPointingSpeedNumber(off, "divisor_y", 0))).toBeNull();
  });

  it("names the numbers behind the speed and keeps exact numbers in range", () => {
    expect(pointingSpeedNumbers(defaultPointingMode("Press")).map((number) => number.path)).toEqual([
      "cursor.multiplier_x", "cursor.divisor_x", "cursor.multiplier_y", "cursor.divisor_y",
    ]);
    expect(withPointingSpeedNumber(defaultPointingMode("Sniper"), "divisor", 999)).toMatchObject({ Sniper: { divisor: 255 } });
    expect(withPointingSpeedNumber(defaultPointingMode("Caret"), "threshold", 0)).toMatchObject({ Caret: { threshold: 1 } });
    expect(() => withPointingSpeedNumber(defaultPointingMode("Caret"), "divisor", 2)).toThrow();
  });
});

describe("flips, directions and keys", () => {
  it("flips horizontally and vertically on every mode, Scroll's pan and wheel included", () => {
    for (const kind of ALL) {
      const flipped = withPointingFlip(withPointingFlip(defaultPointingMode(kind), "x", true), "y", false);
      expect(pointingFlips(flipped)).toEqual({ x: true, y: false });
    }
    expect(withPointingFlip(defaultPointingMode("Scroll"), "y", true)).toMatchObject({ Scroll: { wheel: { invert: true }, pan: { invert: false } } });
  });

  it("turns Caret's and Keypad's directions on and off, and only theirs", () => {
    expect(pointingDirections(withPointingDirection(defaultPointingMode("Caret"), "x", false))).toEqual({ x: false, y: true });
    expect(pointingDirections(defaultPointingMode("Cursor"))).toBeNull();
    expect(() => withPointingDirection(defaultPointingMode("Scroll"), "x", false)).toThrow();
  });

  it("lists Caret's four keys and Keypad's five", () => {
    expect(pointingKeys(defaultPointingMode("Caret")).map((key) => key.field)).toEqual(["keycode_up", "keycode_down", "keycode_left", "keycode_right"]);
    expect(pointingKeys(defaultPointingMode("Keypad"))).toHaveLength(5);
    expect(withPointingKey(defaultPointingMode("Keypad"), "keycode_tap", "Enter")).toMatchObject({ Keypad: { keycode_tap: "Enter" } });
    expect(() => withPointingKey(defaultPointingMode("Caret"), "keycode_tap", "Enter")).toThrow();
  });
});

describe("buttons by name", () => {
  it("names GLIDE's five buttons, an empty mask as none, and anything else not at all", () => {
    expect([1, 2, 4, 8, 16, 0, 3, 32].map(mouseButtonOf)).toEqual(["left", "right", "middle", "back", "forward", "none", null, null]);
    expect(mouseButtonMask("middle")).toBe(4);
  });

  it("sets Drag's latch, Press's button and CursorRemap's tap; only CursorRemap's may be none", () => {
    expect(withPointingButton(defaultPointingMode("Drag"), "right")).toMatchObject({ Drag: { latches: 2, toggled_by: 1 } });
    expect(withPointingButton(defaultPointingMode("Press"), "middle")).toMatchObject({ Press: { holds: 4 } });
    expect(withPointingButton(defaultPointingMode("CursorRemap"), "none")).toMatchObject({ CursorRemap: { primary_button: 0 } });
    expect(() => withPointingButton(defaultPointingMode("Press"), "none")).toThrow();
    expect(pointingButton(defaultPointingMode("Cursor"))).toBeNull();
  });

  it("counts what the window does not show: Drag's gesture button, and a mask it cannot name", () => {
    expect(hiddenPointingSettings(defaultPointingMode("Cursor"))).toBe(0);
    expect(hiddenPointingSettings(defaultPointingMode("Drag"))).toBe(1);
    const odd: PointingMode = { Press: { ...(defaultPointingMode("Press") as { Press: { cursor: never; holds: number } }).Press, holds: 3 } };
    expect(pointingButton(odd)?.button).toBeNull();
    expect(hiddenPointingSettings(odd)).toBe(1);
  });
});

describe("the button a tap ends up as", () => {
  it("is left in Cursor, Sniper and Scroll, the chosen one in Drag, Press and CursorRemap, and none in the others", () => {
    const kinds = ["Cursor", "Sniper", "Scroll", "Caret", "Keypad"] as const;
    expect(kinds.map((kind) => pointingTapButton(defaultPointingMode(kind)))).toEqual(["left", "left", "left", null, null]);
    expect(pointingTapButton(withPointingButton(defaultPointingMode("Press"), "forward"))).toBe("forward");
    expect(pointingTapButton(withPointingButton(defaultPointingMode("CursorRemap"), "none"))).toBe("none");
  });
});

describe("when you tap the pad", () => {
  it("says what a tap does in every mode, and only Cursor's button can be chosen", () => {
    expect(ALL.map((kind) => pointingTap(defaultPointingMode(kind)))).toEqual([
      { kind: "button", button: "left", choosable: true },
      { kind: "button", button: "left", choosable: false },
      { kind: "button", button: "left", choosable: false },
      { kind: "nothing" },
      { kind: "drag" },
      { kind: "press" },
      { kind: "key", code: "No" },
      { kind: "button", button: "left", choosable: true },
    ]);
  });

  it("turns Cursor into CursorRemap for any other button, motion kept, and back for the left one", () => {
    const slow = withPointingSpeed(defaultPointingMode("Cursor"), 1);
    const right = withPointingTapButton(slow, "right");
    expect(right).toEqual({ CursorRemap: { cursor: (slow as { Cursor: object }).Cursor, primary_button: 2 } });
    expect(pointingRowKind(right)).toBe("Cursor");
    expect(withPointingTapButton(right, "none")).toMatchObject({ CursorRemap: { primary_button: 0 } });
    expect(withPointingTapButton(right, "left")).toEqual(slow);
    expect(() => withPointingTapButton(defaultPointingMode("Scroll"), "right")).toThrow();
  });
});

describe("what a mode's motion makes", () => {
  it("is the pointer, scrolling or keys", () => {
    expect(ALL.map((kind) => pointingMotion(defaultPointingMode(kind)))).toEqual(["pointer", "scroll", "pointer", "keys", "pointer", "pointer", "keys", "pointer"]);
  });
});

describe("swapping the two pads", () => {
  it("swaps their defaults and every layer's own, and knows the other pad only with two", () => {
    let config = setPointingModeOn(twoPads(), 0, null, defaultPointingMode("Scroll"));
    config = setPointingModeOn(config, 0, 2, defaultPointingMode("Caret"));
    const swapped = swapPointingDevices(config, 0, 1);
    expect(pointingModeOn(swapped, 1, null)).toEqual(defaultPointingMode("Scroll"));
    expect(pointingModeOn(swapped, 0, null)).toEqual(defaultPointingMode("Cursor"));
    expect(pointingOverrideLayers(swapped, 1)).toEqual([2]);
    expect(pointingOverrideLayers(swapped, 0)).toEqual([]);
    expect(swapPointingDevices(swapped, 1, 0)).toEqual(config);
    expect(otherPointingDevice(config, 0)).toBe(1);
    expect(otherPointingDevice(addPointingDevice(config, 5), 0)).toBeNull();
  });
});

describe("changing mode", () => {
  it("keeps the pointer motion whole between Cursor, Drag, Press and CursorRemap", () => {
    const slow = withPointingFlip(withPointingSpeed(defaultPointingMode("Cursor"), 1), "x", true);
    const drag = switchPointingKind(slow, "Drag");
    expect(drag).toMatchObject({ Drag: { cursor: (slow as { Cursor: object }).Cursor, latches: 1 } });
    expect(switchPointingKind(drag, "Cursor")).toEqual(slow);
  });

  it("keeps the speed step and the flips to other modes", () => {
    const fast = withPointingFlip(withPointingSpeed(defaultPointingMode("Cursor"), 5), "y", true);
    const scroll = switchPointingKind(fast, "Scroll");
    expect(pointingSpeed(scroll)).toEqual({ step: 5, exact: true });
    expect(pointingFlips(scroll)).toEqual({ x: false, y: true });
    expect(pointingSummary(scroll)).toEqual({ kind: "Scroll", step: 5, flipped: true });
  });
});
