// What a feature adds to the keymap's canvas (ADR 0125). The feature makes its
// part in a hook of its own; the canvas (ui/keymap/KeymapCenter.tsx) combines
// it with the rest and knows only this. When each thing here is asked, and so
// who takes a press first, is written once, in ui/keymap/canvasPresses.ts.

import type { ReactNode } from "react";
import type { KeyAction } from "../../model/action-types";
import type { KeyView } from "../../model/keyboard";
import type { KeyboardCanvasProps } from "../KeyboardCanvas";
import type { MenuEntry } from "../RowMenu";
import type { KeyDecor } from "./decor";

/** What the feature does with a press on the board. */
export interface PartPresses {
  /** The board is only for show: a click or Enter on a key does nothing on the keymap, and Space moves none. */
  inert: boolean;
  /** A press on a key, before it can select: true when the feature took it. */
  take: (key: KeyView) => boolean;
  /** A press on the empty board, before it clears the selection: true when it is to do no more. */
  takeEmpty: () => boolean;
  /** The next press is spoken for, so it picks no key up. Asked at the press, not as drawn. */
  waiting: () => boolean;
  /** "many": a plain press adds a key to the selection or removes it. */
  choosing: "many" | null;
  /** What a press that does not select gives the key, and every key it is dragged over; null when nothing. */
  brush: ((key: KeyView) => void) | null;
}

/** What it shows in place of the plain keyboard. The hover card and the touch hint step aside for it. */
export interface PartBoard {
  draw: (canvas: KeyboardCanvasProps) => ReactNode;
  /** Over the board. */
  bar: ReactNode;
  /** In the board's corner. */
  tools: ReactNode;
}

export interface CanvasPart {
  /** What it adds to a key's look. */
  look: (key: KeyView, action: KeyAction | undefined) => Partial<KeyDecor>;
  presses: PartPresses;
  /** Its entries in a key's menu, under the key's name; `close` closes the menu. */
  menu: (key: KeyView, close: () => void) => MenuEntry[];
  /** Null while the keyboard is drawn plain. */
  board: PartBoard | null;
}
