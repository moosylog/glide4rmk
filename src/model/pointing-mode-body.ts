// Reading and writing one field inside a pointing mode, by a path such as
// `cursor.divisor_y`: the shared step under the speed and settings rules
// (pointing-speed.ts, pointing-settings.ts). Pure; a write returns a new mode.

import type { PointingMode } from "./wire";
import { pointingModeKind, type PointingModeKind } from "./pointing";

function body(mode: PointingMode): Record<string, unknown> {
  return (mode as unknown as Record<string, Record<string, unknown>>)[pointingModeKind(mode)];
}

/** A field of the mode's own settings, by path. */
export function modeField<T>(mode: PointingMode, path: string): T {
  return path.split(".").reduce<unknown>((at, part) => (at as Record<string, unknown>)[part], body(mode)) as T;
}

/** The mode with one field set, by path. */
export function withModeField(mode: PointingMode, path: string, value: unknown): PointingMode {
  const next = structuredClone(body(mode));
  const parts = path.split(".");
  const last = parts.pop()!;
  parts.reduce<Record<string, unknown>>((at, part) => at[part] as Record<string, unknown>, next)[last] = value;
  return { [pointingModeKind(mode)]: next } as unknown as PointingMode;
}

/** Where a mode keeps its pointer motion: Cursor at its top, Drag, Press and
 *  CursorRemap under `cursor`; null for a mode without pointer motion. */
export function cursorPrefix(kind: PointingModeKind): string | null {
  if (kind === "Cursor") return "";
  return kind === "Drag" || kind === "Press" || kind === "CursorRemap" ? "cursor." : null;
}
