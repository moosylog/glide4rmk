import { describe, expect, it } from "vitest";
import type { DeviceReports } from "../device-state";
import { conditionsOffered, conditionsUsed, previewReports } from "./preview-conditions";
import { statusLightOf, withStatusLight } from "./status-light";

const RED = { r: 255, g: 0, b: 0 };
const device: Pick<DeviceReports, "battery" | "peripheralBattery" | "connection" | "ledIndicator"> = { battery: "Unavailable", peripheralBattery: "Unavailable", connection: null, ledIndicator: null };

describe("preview conditions", () => {
  it("offers only what the lights ask about", () => {
    expect(conditionsUsed([], [])).toEqual([]);
    const lock = withStatusLight([], 0, 1, { kind: "lock", lock: "caps_lock", on: RED, off: null });
    const both = withStatusLight(lock, 0, 2, { kind: "battery", level: 40, below: RED, above: RED });
    expect(statusLightOf(both, 0, 2)?.kind).toBe("battery");
    expect(conditionsUsed(both, [])).toEqual(["batteryLow", "caps_lock"]);
    expect(conditionsUsed(withStatusLight([], 0, 3, { kind: "usb" }), [])).toContain("usb");
  });

  it("always offers the locks where lights can follow a condition", () => {
    expect(conditionsOffered([], true)).toEqual(["caps_lock", "num_lock", "scroll_lock"]);
    expect(conditionsOffered(["batteryLow", "caps_lock"], true)).toEqual(["batteryLow", "caps_lock", "num_lock", "scroll_lock"]);
    expect(conditionsOffered(["usb"], false)).toEqual(["usb"]);
  });

  it("pretends only the chosen ones", () => {
    expect(previewReports(device, new Set(), [])).toBe(device);
    const low = previewReports(device, new Set(["batteryLow", "caps_lock"]), []);
    expect(low.battery).toEqual({ Available: { charge_state: "Discharging", level: 5 } });
    expect(low.ledIndicator?.caps_lock).toBe(true);
    expect(low.connection).toBeNull();
  });
});
