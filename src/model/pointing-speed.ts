// A touchpad's speed in GLIDE's words: seven steps from very slow to very
// fast, each a fraction of the mode's normal speed (its firmware default).
// Pointer modes keep speed as a multiplier and a divisor per axis; Caret and
// Keypad as the motion needed for one key (higher = slower). The window shows
// the step; "Exact numbers" shows what is behind it (ui/pointing/SpeedField.tsx).

import type { PointingMode } from "./wire";
import { pointingModeKind, type PointingModeKind } from "./pointing";
import { cursorPrefix, modeField, withModeField } from "./pointing-mode-body";

/** GLIDE's seven speeds, slowest first, as a fraction of normal. */
export const POINTING_SPEED_STEPS: ReadonlyArray<readonly [number, number]> = [[1, 4], [1, 2], [3, 4], [1, 1], [3, 2], [2, 1], [3, 1]];
export const POINTING_NORMAL_SPEED = 3;

const NORMAL_THRESHOLD = 100;
const BYTE = 255;
const THRESHOLD_MAX = 32767;

const NORMAL_RATIO: Partial<Record<PointingModeKind, readonly [number, number]>> = {
  Cursor: [1, 1],
  Drag: [1, 1],
  Press: [1, 1],
  CursorRemap: [1, 1],
  Scroll: [1, 8],
  Sniper: [1, 4],
};

/** One number behind the speed: where it sits in the mode (`cursor.divisor_y`), its axis and part. */
export interface PointingSpeedNumber {
  path: string;
  axis: "x" | "y" | "both" | "wheel" | "pan";
  part: "multiplier" | "divisor" | "threshold";
  value: number;
  min: number;
  max: number;
}

/** The numbers behind a mode's speed, multiplier before divisor for each axis. */
export function pointingSpeedNumbers(mode: PointingMode): PointingSpeedNumber[] {
  const kind = pointingModeKind(mode);
  const num = (path: string, axis: PointingSpeedNumber["axis"], part: PointingSpeedNumber["part"]): PointingSpeedNumber => ({
    path,
    axis,
    part,
    value: modeField<number>(mode, path),
    min: part === "threshold" ? 1 : 0,
    max: part === "threshold" ? THRESHOLD_MAX : BYTE,
  });
  const prefix = cursorPrefix(kind);
  if (prefix !== null) {
    return (["x", "y"] as const).flatMap((axis) => [num(`${prefix}multiplier_${axis}`, axis, "multiplier"), num(`${prefix}divisor_${axis}`, axis, "divisor")]);
  }
  if (kind === "Scroll") return (["wheel", "pan"] as const).flatMap((axis) => [num(`${axis}.multiplier`, axis, "multiplier"), num(`${axis}.divisor`, axis, "divisor")]);
  if (kind === "Sniper") return [num("multiplier", "both", "multiplier"), num("divisor", "both", "divisor")];
  if (kind === "Caret") return [num("threshold", "both", "threshold")];
  return [num("threshold_x", "x", "threshold"), num("threshold_y", "y", "threshold")];
}

/** One number behind the speed set exactly, kept within its range. */
export function withPointingSpeedNumber(mode: PointingMode, path: string, value: number): PointingMode {
  const number = pointingSpeedNumbers(mode).find((candidate) => candidate.path === path);
  if (!number) throw new Error(`${pointingModeKind(mode)} has no speed number ${path}.`);
  if (!Number.isFinite(value)) return mode;
  return withModeField(mode, path, Math.max(number.min, Math.min(number.max, Math.round(value))));
}

const isThreshold = (mode: PointingMode) => {
  const kind = pointingModeKind(mode);
  return kind === "Caret" || kind === "Keypad";
};

/** Each axis that is on, with its speed as a fraction of normal. A zero
 *  multiplier or divisor turns an axis off (the firmware's rule). */
function axisSpeeds(mode: PointingMode): number[] {
  const numbers = pointingSpeedNumbers(mode);
  if (isThreshold(mode)) return numbers.map((number) => NORMAL_THRESHOLD / number.value);
  const [normalM, normalD] = NORMAL_RATIO[pointingModeKind(mode)]!;
  const speeds: number[] = [];
  for (let i = 0; i < numbers.length; i += 2) {
    const [m, d] = [numbers[i].value, numbers[i + 1].value];
    if (m > 0 && d > 0) speeds.push((m * normalD) / (d * normalM));
  }
  return speeds;
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** The numbers a step gives: every axis for Caret and Keypad, every axis that is on otherwise. */
function numbersAt(mode: PointingMode, step: number): Array<{ path: string; value: number }> {
  const [m, d] = POINTING_SPEED_STEPS[step];
  const numbers = pointingSpeedNumbers(mode);
  if (isThreshold(mode)) return numbers.map(({ path }) => ({ path, value: Math.round((NORMAL_THRESHOLD * d) / m) }));
  const [normalM, normalD] = NORMAL_RATIO[pointingModeKind(mode)]!;
  const common = gcd(normalM * m, normalD * d);
  const out: Array<{ path: string; value: number }> = [];
  for (let i = 0; i < numbers.length; i += 2) {
    if (numbers[i].value === 0 || numbers[i + 1].value === 0) continue;
    out.push({ path: numbers[i].path, value: (normalM * m) / common }, { path: numbers[i + 1].path, value: (normalD * d) / common });
  }
  return out;
}

/** The step nearest a mode's speed (the mean of its axes), and whether every
 *  number is exactly that step's; null for a mode with every axis off. */
export function pointingSpeed(mode: PointingMode): { step: number; exact: boolean } | null {
  const speeds = axisSpeeds(mode);
  if (speeds.length === 0) return null;
  const mean = speeds.reduce((sum, speed) => sum + Math.log(speed), 0) / speeds.length;
  const distance = (i: number) => Math.abs(mean - Math.log(POINTING_SPEED_STEPS[i][0] / POINTING_SPEED_STEPS[i][1]));
  const step = POINTING_SPEED_STEPS.reduce((best, _, i) => (distance(i) < distance(best) ? i : best), POINTING_NORMAL_SPEED);
  const own = new Map(pointingSpeedNumbers(mode).map((number) => [number.path, number.value]));
  const at = numbersAt(mode, step);
  const exact = at.length === own.size && at.every(({ path, value }) => own.get(path) === value);
  return { step, exact };
}

/** A mode at one of GLIDE's speeds on every axis that is on; an axis turned off stays off. */
export function withPointingSpeed(mode: PointingMode, step: number): PointingMode {
  if (!POINTING_SPEED_STEPS[step]) throw new Error(`No speed step ${step}.`);
  return numbersAt(mode, step).reduce((next, { path, value }) => withModeField(next, path, value), mode);
}
