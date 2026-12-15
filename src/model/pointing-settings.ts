// A touchpad mode's settings in GLIDE's terms, besides its speed
// (pointing-speed.ts): which way it moves (Flip horizontal / Flip vertical),
// which directions Caret and Keypad use, their keys, the mouse button Drag,
// Press and CursorRemap use (left, right, middle, back, forward; never a bit mask on screen),
// what the window does not show, changing modes, and the short summary on the
// canvas. Pure; the window (ui/pointing/) only shows these and calls `io`.

import type { CursorConfig, HidKeyCode, PointingMode } from "./wire";
import { defaultPointingMode, pointingModeKind, type PointingModeKind } from "./pointing";
import { cursorPrefix, modeField, withModeField } from "./pointing-mode-body";
import { pointingSpeed, withPointingSpeed } from "./pointing-speed";

export type PointingAxis = "x" | "y";

/** Where a mode keeps its flip for an axis: Scroll's pan is X, its wheel Y. */
function flipPath(mode: PointingMode, axis: PointingAxis): string {
  const kind = pointingModeKind(mode);
  if (kind === "Scroll") return axis === "x" ? "pan.invert" : "wheel.invert";
  return `${cursorPrefix(kind) ?? ""}invert_${axis}`;
}

/** Whether the mode is flipped horizontally (x) and vertically (y). */
export function pointingFlips(mode: PointingMode): Record<PointingAxis, boolean> {
  return { x: modeField<boolean>(mode, flipPath(mode, "x")), y: modeField<boolean>(mode, flipPath(mode, "y")) };
}

export function withPointingFlip(mode: PointingMode, axis: PointingAxis, flipped: boolean): PointingMode {
  return withModeField(mode, flipPath(mode, axis), flipped);
}

const hasDirections = (kind: PointingModeKind) => kind === "Caret" || kind === "Keypad";

/** Caret's and Keypad's directions: whether left–right (x) and up–down (y) send keys; null for other modes. */
export function pointingDirections(mode: PointingMode): Record<PointingAxis, boolean> | null {
  if (!hasDirections(pointingModeKind(mode))) return null;
  return { x: !modeField<boolean>(mode, "disable_x"), y: !modeField<boolean>(mode, "disable_y") };
}

export function withPointingDirection(mode: PointingMode, axis: PointingAxis, on: boolean): PointingMode {
  if (!hasDirections(pointingModeKind(mode))) throw new Error(`${pointingModeKind(mode)} has no directions.`);
  return withModeField(mode, `disable_${axis}`, !on);
}

export type PointingKeyField = "keycode_up" | "keycode_down" | "keycode_left" | "keycode_right" | "keycode_tap";

/** The keys a mode sends, in the window's order: Caret's four, Keypad's four and its tap. */
export function pointingKeys(mode: PointingMode): Array<{ field: PointingKeyField; code: HidKeyCode }> {
  const kind = pointingModeKind(mode);
  if (!hasDirections(kind)) return [];
  const fields: PointingKeyField[] = ["keycode_up", "keycode_down", "keycode_left", "keycode_right", ...(kind === "Keypad" ? (["keycode_tap"] as const) : [])];
  return fields.map((field) => ({ field, code: modeField<HidKeyCode>(mode, field) }));
}

export function withPointingKey(mode: PointingMode, field: PointingKeyField, code: HidKeyCode): PointingMode {
  if (!pointingKeys(mode).some((key) => key.field === field)) throw new Error(`${pointingModeKind(mode)} has no ${field}.`);
  return withModeField(mode, field, code);
}

/** The mouse buttons the window names, with their place in the HID report
 *  (bit 0 first): GLIDE's five, Back and Forward being buttons 4 and 5. */
export const MOUSE_BUTTONS = ["left", "right", "middle", "back", "forward"] as const;
export type MouseButton = (typeof MOUSE_BUTTONS)[number];
const BUTTON_BIT: Record<MouseButton, number> = { left: 1, right: 2, middle: 4, back: 8, forward: 16 };

/** The button a mask holds: one named button, "none" for an empty mask, null
 *  for anything else (several buttons, or one the window does not name). */
export function mouseButtonOf(mask: number): MouseButton | "none" | null {
  if (mask === 0) return "none";
  return MOUSE_BUTTONS.find((button) => BUTTON_BIT[button] === mask) ?? null;
}

export function mouseButtonMask(button: MouseButton | "none"): number {
  return button === "none" ? 0 : BUTTON_BIT[button];
}

const BUTTON_FIELD: Partial<Record<PointingModeKind, { path: string; none: boolean }>> = {
  Drag: { path: "latches", none: false },
  Press: { path: "holds", none: false },
  CursorRemap: { path: "primary_button", none: true },
};

/** The button a mode uses: Drag's held while latched, Press's held while
 *  touched, CursorRemap's sent by a tap (which may be none). Null for other modes. */
export function pointingButton(mode: PointingMode): { button: MouseButton | "none" | null; allowsNone: boolean } | null {
  const field = BUTTON_FIELD[pointingModeKind(mode)];
  if (!field) return null;
  const button = mouseButtonOf(modeField<number>(mode, field.path));
  return { button: button === "none" && !field.none ? null : button, allowsNone: field.none };
}

export function withPointingButton(mode: PointingMode, button: MouseButton | "none"): PointingMode {
  const field = BUTTON_FIELD[pointingModeKind(mode)];
  if (!field || (button === "none" && !field.none)) throw new Error(`${pointingModeKind(mode)} cannot use ${button}.`);
  return withModeField(mode, field.path, mouseButtonMask(button));
}

/** How many of a mode's settings the window does not show; they are kept as
 *  they are. Drag's gesture button always; a button mask it cannot name. */
export function hiddenPointingSettings(mode: PointingMode): number {
  const kind = pointingModeKind(mode);
  return (kind === "Drag" ? 1 : 0) + (pointingButton(mode)?.button === null ? 1 : 0);
}

/** A mode changed to another kind, keeping what both have: the pointer motion
 *  between Cursor, Drag, Press and CursorRemap whole; otherwise the speed step
 *  and the flips. Everything else is the new kind's default. */
export function switchPointingKind(mode: PointingMode, kind: PointingModeKind): PointingMode {
  const from = pointingModeKind(mode);
  if (from === kind) return mode;
  let next = defaultPointingMode(kind);
  if (cursorPrefix(from) !== null && cursorPrefix(kind) !== null) {
    const cursor = "Cursor" in mode ? mode.Cursor : modeField<CursorConfig>(mode, "cursor");
    return kind === "Cursor" ? { Cursor: structuredClone(cursor) } : withModeField(next, "cursor", structuredClone(cursor));
  }
  const speed = pointingSpeed(mode);
  if (speed && pointingSpeed(next)) next = withPointingSpeed(next, speed.step);
  const flips = pointingFlips(mode);
  for (const axis of ["x", "y"] as const) next = withPointingFlip(next, axis, flips[axis]);
  return next;
}

/** What a touchpad does, for the canvas and the window's rail: its mode, its
 *  speed step (null without one) and whether it is flipped. */
export interface PointingSummary {
  kind: PointingModeKind;
  step: number | null;
  flipped: boolean;
}

export function pointingSummary(mode: PointingMode): PointingSummary {
  const flips = pointingFlips(mode);
  return { kind: pointingModeKind(mode), step: pointingSpeed(mode)?.step ?? null, flipped: flips.x || flips.y };
}

/** The button a tap on the pad ends up as, for the drawing inside the pad:
 *  CursorRemap's chosen one, the one Drag latches or Press holds, and in
 *  Cursor, Sniper and Scroll the pad's own primary button, passed through as
 *  the left one (RMK's pointing processor). Null where a tap is no mouse
 *  button (Caret, Keypad). */
export function pointingTapButton(mode: PointingMode): MouseButton | "none" | null {
  const kind = pointingModeKind(mode);
  if (kind === "Cursor" || kind === "Sniper" || kind === "Scroll") return "left";
  return pointingButton(mode)?.button ?? null;
}

/** What a tap on the pad does, as the window's "When you tap the pad" shows
 *  it for every mode. RMK passes the pad's own click through as the left
 *  button in Cursor, Sniper and Scroll; only Cursor can have it remapped
 *  (CursorRemap). Keypad's tap presses a key; Drag's grabs and lets go; in
 *  Press touching is the click; Caret spends it on nothing. */
export type PointingTap =
  | { kind: "button"; button: MouseButton | "none" | null; choosable: boolean }
  | { kind: "key"; code: HidKeyCode }
  | { kind: "drag" }
  | { kind: "press" }
  | { kind: "nothing" };

export function pointingTap(mode: PointingMode): PointingTap {
  const kind = pointingModeKind(mode);
  if (kind === "CursorRemap") return { kind: "button", button: pointingButton(mode)!.button, choosable: true };
  if (kind === "Cursor") return { kind: "button", button: "left", choosable: true };
  if (kind === "Scroll" || kind === "Sniper") return { kind: "button", button: "left", choosable: false };
  if (kind === "Keypad") return { kind: "key", code: modeField<HidKeyCode>(mode, "keycode_tap") };
  if (kind === "Drag") return { kind: "drag" };
  return kind === "Press" ? { kind: "press" } : { kind: "nothing" };
}

/** The mode with its tap sending this button: Cursor with any other than the
 *  left one becomes CursorRemap (its motion kept), and back with the left one. */
export function withPointingTapButton(mode: PointingMode, button: MouseButton | "none"): PointingMode {
  const kind = pointingModeKind(mode);
  if (kind !== "Cursor" && kind !== "CursorRemap") throw new Error(`A tap's button cannot be chosen in ${kind}.`);
  const cursor = "Cursor" in mode ? mode.Cursor : modeField<CursorConfig>(mode, "cursor");
  if (button === "left") return { Cursor: structuredClone(cursor) };
  return { CursorRemap: { cursor: structuredClone(cursor), primary_button: mouseButtonMask(button) } };
}

/** The mode's place in the window's row: CursorRemap is Cursor with its tap remapped. */
export function pointingRowKind(mode: PointingMode): PointingModeKind {
  const kind = pointingModeKind(mode);
  return kind === "CursorRemap" ? "Cursor" : kind;
}

/** What a mode's motion makes, for how its direction is put in words: the
 *  pointer moves, the page scrolls, or keys are pressed. */
export type PointingMotion = "pointer" | "scroll" | "keys";

export function pointingMotion(mode: PointingMode): PointingMotion {
  const kind = pointingModeKind(mode);
  if (kind === "Scroll") return "scroll";
  return kind === "Caret" || kind === "Keypad" ? "keys" : "pointer";
}
