// What a screen shows and selects: plain data, so the pure key-selection and
// lighting-preview rules can name it. The state that holds it is `View` in
// workbench/state.ts (ADR 0087).

/** The screen on show: one section of one area (src/ui/areas.ts). */
export type Mode =
  | "keymap"
  | "combos"
  | "morse"
  | "macros"
  | "forks"
  | "profiles"
  | "transforms"
  | "device"
  | "usage";

/** Which lights a preview shows: the keyboard as it is now (its active layers
 *  and the overlay), or one layer's scene table. */
export type LightingTarget = "overlay" | number;

export type Selection =
  /** `more`: the other keys selected with this one, which is the last one
   *  selected and the one the key editor shows (model/key-selection.ts). */
  | { type: "key"; row: number; col: number; more?: ReadonlyArray<{ row: number; col: number }> }
  | { type: "encoder"; id: number }
  | { type: "pointing"; id: number }
  /** A combo open in Focus Mode: key clicks add or remove its keys. */
  | { type: "combo"; index: number };

/** What the screen shows: never drafted, sent or undone. */
export interface View {
  /** The section on show. */
  mode: Mode;
  /** The layer on show. */
  uiLayer: number;
  /** The keys, encoder, pad or combo selected. */
  selection: Selection | null;
  /** LED ids to highlight (zone hover). */
  hoverLeds: number[] | null;
}
