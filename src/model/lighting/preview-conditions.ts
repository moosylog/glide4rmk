// The conditions a screen can pretend for the board ("Show as if: Caps Lock
// on · Battery low"): the locks always, so one can be tried before a light uses
// it, and of the rest only those the lights in use ask about. Pure.

import type { BatteryStatus, ConnectionStatus, LightingConditionalSceneCell } from "../wire";
import type { RuntimeLightingRule } from "./runtime-rule";
import type { DeviceReports } from "../device-state";

export const PREVIEW_CONDITIONS = ["batteryLow", "charging", "usb", "bluetooth", "caps_lock", "num_lock", "scroll_lock"] as const;
export type PreviewCondition = (typeof PREVIEW_CONDITIONS)[number];

const LOCKS = ["caps_lock", "num_lock", "scroll_lock"] as const;
/** The level "Battery low" pretends: below every level a status light offers. */
const LOW_LEVEL = 5;
/** The level a pretended battery has when it is not low. */
const FULL_LEVEL = 100;

/** The conditions any of these lights asks about, in the buttons' order. */
export function conditionsUsed(
  rules: readonly RuntimeLightingRule[],
  builtIn: readonly LightingConditionalSceneCell[],
): PreviewCondition[] {
  const used = new Set<PreviewCondition>();
  for (const cell of [...builtIn, ...rules.map((rule) => rule.cell)]) {
    const battery = cell.conditions.battery;
    if (!battery) continue;
    if (battery.min_level !== undefined || battery.max_level !== undefined) used.add("batteryLow");
    if (battery.charge === "Charging") used.add("charging");
  }
  for (const rule of rules) {
    for (const lock of LOCKS) if (rule.indicators?.[lock] !== undefined) used.add(lock);
    const connection = rule.connection;
    if (!connection) continue;
    if (connection.transport === "Usb" || connection.usb_connected !== undefined) used.add("usb");
    if (connection.transport === "Ble" || connection.profile !== undefined || connection.ble_state !== undefined) used.add("bluetooth");
  }
  return PREVIEW_CONDITIONS.filter((condition) => used.has(condition));
}

/** The buttons to offer: what the lights use and, where lights can follow a
 *  condition at all (`locks`), the three locks too. */
export function conditionsOffered(used: readonly PreviewCondition[], locks: boolean): PreviewCondition[] {
  const offered = new Set<PreviewCondition>([...used, ...(locks ? LOCKS : [])]);
  return PREVIEW_CONDITIONS.filter((condition) => offered.has(condition));
}

/** The first Bluetooth profile the rules ask about, for "Bluetooth" to choose. */
const profileOf = (rules: readonly RuntimeLightingRule[]) =>
  Math.min(...rules.flatMap((rule) => (rule.connection?.profile === undefined ? [] : [rule.connection.profile])), 16) % 16;

function pretendedBattery(real: BatteryStatus, on: ReadonlySet<PreviewCondition>): BatteryStatus {
  const low = on.has("batteryLow");
  const charging = on.has("charging");
  if (!low && !charging) return real;
  const level = low ? LOW_LEVEL : real === "Unavailable" ? FULL_LEVEL : real.Available.level;
  return { Available: { charge_state: charging ? "Charging" : "Discharging", level } };
}

function pretendedConnection(
  real: ConnectionStatus | null,
  on: ReadonlySet<PreviewCondition>,
  rules: readonly RuntimeLightingRule[],
): ConnectionStatus | null {
  const usb = on.has("usb");
  const bluetooth = on.has("bluetooth");
  if (!usb && !bluetooth) return real;
  const selected = profileOf(rules);
  const ble = Array.from({ length: selected + 1 }, (_, index) => ({
    state: bluetooth && index === selected ? ("Connected" as const) : ("Inactive" as const),
    bonded: index === selected,
  }));
  return { usb: usb ? "Configured" : "Disabled", ble, selected, preferred: bluetooth ? "Ble" : "Usb" };
}

/** The keyboard's reports with the chosen conditions pretended. */
export function previewReports<D extends Pick<DeviceReports, "battery" | "peripheralBattery" | "connection" | "ledIndicator">>(
  device: D,
  on: ReadonlySet<PreviewCondition>,
  rules: readonly RuntimeLightingRule[],
): D {
  if (on.size === 0) return device;
  const locked = LOCKS.some((lock) => on.has(lock));
  return {
    ...device,
    battery: pretendedBattery(device.battery, on),
    peripheralBattery: pretendedBattery(device.peripheralBattery, on),
    connection: pretendedConnection(device.connection, on, rules),
    ledIndicator: locked
      ? { compose: false, kana: false, caps_lock: on.has("caps_lock"), num_lock: on.has("num_lock"), scroll_lock: on.has("scroll_lock") }
      : device.ledIndicator,
  };
}
