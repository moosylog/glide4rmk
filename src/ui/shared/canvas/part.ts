// What a feature adds to the keymap's canvas (ADR 0125). The feature makes its
// part in a hook of its own and gives only what it has; the canvas
// (ui/keymap/KeymapCenter.tsx) combines the parts (canvasParts.ts there) and
// knows only this. Who takes a press first is written once, in
// ui/keymap/canvasPresses.ts.

import type { ReactNode } from "react";
import type { KeyAction } from "../../../model/action-types";
import type { KeyDecoration } from "../../../model/decorations";
import type { KeyView } from "../../../model/keyboard";
import type { KeyboardCanvasProps } from "../KeyboardCanvas";
import type { MenuEntry } from "../RowMenu";
import type { KeyDecor } from "./decor";

/** What the feature does with a press on the board; what it leaves out it leaves to the rest. */
export interface PartPresses {
  /** The board is only for show: a click, Enter or Space on a key does nothing on the keymap. */
  inert?: boolean;
  /** A press on a key, before it can select: true when the feature took it. */
  take?: (key: KeyView) => boolean;
  /** A press on the empty board, before it clears the selection: true when it is to do no more. */
  takeEmpty?: () => boolean;
  /** The next press is spoken for, so it picks no key up. Asked at the press, not as drawn. */
  waiting?: () => boolean;
  /** "many": a plain press adds a key to the selection or removes it. */
  choosing?: "many" | null;
  /** What a press that does not select gives the key, and every key it is dragged over; null when nothing. */
  brush?: ((key: KeyView) => void) | null;
}

/** What it shows in place of the plain keyboard. The hover card and the touch hint step aside for it. */
export interface PartBoard {
  draw: (canvas: KeyboardCanvasProps) => ReactNode;
  /** Over the board, under the pill. */
  bar: ReactNode;
  /** In the board's corner. */
  tools: ReactNode;
}

/** Pointing devices and add-on modules on the board, and what a click on one does. */
export type PartDevices = Pick<
  KeyboardCanvasProps,
  "pointingDevices" | "pointingDeviceDecorFor" | "onPointingDeviceActivate" | "addOns" | "addOnDecorFor" | "onAddOnActivate"
>;

export interface CanvasPart {
  /** The words, picture and colors it gives a key: they go into the key's face (keyface/keyLook.ts). */
  decoration?: (key: KeyView) => KeyDecoration | undefined;
  /** What it adds to a key's look. */
  look?: (key: KeyView, action: KeyAction | undefined) => Partial<KeyDecor>;
  presses?: PartPresses;
  /** Its entries in a key's menu, under the key's name; `close` closes the menu. */
  menu?: (key: KeyView, close: () => void) => MenuEntry[];
  /** The shortcuts it answers on the selected key, as `aria-keyshortcuts` names them. */
  shortcuts?: string;
  /** Over the board, above the pill; the touch hint steps aside for it. */
  bar?: ReactNode;
  /** For the pill, while no move is under way. */
  message?: string | null;
  /** Null while the keyboard is drawn plain. */
  board?: PartBoard | null;
  devices?: PartDevices;
  /** A window of its own, which opens and closes itself. */
  window?: ReactNode;
}
