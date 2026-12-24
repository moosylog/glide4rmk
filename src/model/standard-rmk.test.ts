import { describe, expect, it } from "vitest";
import { knownToStandardRmk } from "./standard-rmk";

describe("what standard RMK knows", () => {
  it("takes keys, layers, tap-holds and macros", () => {
    expect(knownToStandardRmk("Transparent")).toBe(true);
    expect(knownToStandardRmk({ TapHold: [{ Key: { Hid: "A" } }, { LayerOn: 1 }, 255] })).toBe(true);
    expect(knownToStandardRmk({ Single: { KeyboardControl: "ComboToggle" } })).toBe(true);
    expect(knownToStandardRmk([[0, 1, [{ Single: { User: 3 } }]]])).toBe(true);
  });

  it("refuses the fork's own, wherever it sits", () => {
    expect(knownToStandardRmk({ Single: { KeyboardControl: "OutputUsb" } })).toBe(false);
    expect(knownToStandardRmk({ Single: { Key: { Hid: "BrightnessAuto" } } })).toBe(false);
    expect(knownToStandardRmk({ LayerModTap: [1, "LAlt", "Tab"] })).toBe(false);
    expect(knownToStandardRmk([{ TapHold: ["No", { Light: "OutputModeCycle" }, 0] }])).toBe(false);
  });
});
