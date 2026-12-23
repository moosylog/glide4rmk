// What a status light can show, and its words.

import { type Lock } from "../../model/lighting/status-light";
import { useTerms, type TermId } from "../terms";
import type { KeyLight } from "../../model/lighting/key-light";

export type StatusKind = Exclude<KeyLight, { kind: "off" | "below" | "color" }>;
export type Shows = Lock | "battery" | "bar" | "bluetooth" | "usb" | "effects" | "policy";

/** `needs`: what the keyboard (or, for a bar, the keys chosen) must have for it. */
export const SHOWS: Array<{ id: Shows; label: string | TermId; isTerm?: true; needs?: "wireless" | "bar" | "effects" | "policy" }> = [
  { id: "caps_lock", label: "Caps Lock" },
  { id: "num_lock", label: "Num Lock" },
  { id: "scroll_lock", label: "Scroll Lock" },
  { id: "battery", label: "device.battery", isTerm: true },
  { id: "bar", label: "Battery bar", needs: "bar" },
  { id: "bluetooth", label: "ble.name", isTerm: true, needs: "wireless" },
  { id: "usb", label: "USB", needs: "wireless" },
  { id: "effects", label: "keyLight.showsEffects", isTerm: true, needs: "effects" },
  { id: "policy", label: "keyLight.showsPolicy", isTerm: true, needs: "policy" },
];

export const showsOf = (light: StatusKind): Shows => (light.kind === "lock" ? light.lock : light.kind);

/** What a status light shows, in the app's words. */
export function showsLabel(light: StatusKind, term: ReturnType<typeof useTerms>): string {
  const option = SHOWS.find((each) => each.id === showsOf(light))!;
  return option.isTerm ? term(option.label as TermId) : option.label;
}
