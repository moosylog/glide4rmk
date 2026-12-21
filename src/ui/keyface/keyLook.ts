// How one key looks on the canvas, the print and the picture: the face of what
// it does, then what GLIDE gave it over that (ADR 0094, 0095). Pure: the keymap
// screen adds its own state (selection, lights) around it; a sheet is this alone.

import type { KeyAction, Morse } from "../../model/action-types";
import { inkOn, type KeyDecoration } from "../../model/decorations";
import type { KeyGlyph } from "../labels";
import { hasPicture, keyFace, type FaceContext } from "./keyFace";

export interface KeyLookInput {
  /** What the key does; undefined for a place with no binding. */
  action: KeyAction | undefined;
  /** The board's own label for a place with no binding. */
  boardLabel?: string;
  decoration?: KeyDecoration;
  morse: readonly Morse[];
  face: FaceContext;
  /** Show what Shift types on this layer (GLIDE: the base layer, or every layer by the preference). */
  shifted: boolean;
}

export interface KeyLook {
  glyph: KeyGlyph;
  /** The colour given to the key and the ink that reads on it. */
  appearance?: { background: string; ink: "dark" | "light" };
}

export function keyLook({ action, boardLabel, decoration, morse, face, shifted }: KeyLookInput): KeyLook {
  const glyph: KeyGlyph = action !== undefined ? keyFace(action, morse, face) : { text: "" };
  if (!shifted) glyph.top = undefined;
  // A key with no binding at all shows the board's label.
  if (action === undefined && boardLabel) {
    glyph.text = boardLabel;
    glyph.dim = true;
  }
  // Its own words and picture over what the key does; its colour on the cap.
  if (decoration?.label) glyph.text = decoration.label;
  if (decoration?.icon && hasPicture(decoration.icon)) glyph.face = [{ icon: decoration.icon }];
  return { glyph, appearance: decoration?.background ? { background: decoration.background, ink: inkOn(decoration.background) } : undefined };
}
