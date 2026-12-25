// What the canvas shows on each key, encoder and touchpad: decided by the screen
// that draws it, passed in, never worked out here.

import type { PointingModeKind } from "../../../model/pointing";
import type { KeyAppearanceLook } from "../keyface/keyLook";
import type { MouseButton } from "../../../model/pointing-settings";
import type { KeyGlyph } from "../labels";
import type { SpecialKey } from "../theme/themes";

export interface KeyDecor {
  glyph?: KeyGlyph;
  /** Accessible description of the key and its current action. */
  ariaLabel?: string;
  ariaKeyShortcuts?: string;
  /** Per-key lighting color (CSS), rendered as a flat cap fill. */
  fill?: string;
  /** The colours GLIDE gave the key (ADR 0094). */
  appearance?: KeyAppearanceLook;
  /** "Highlight special keys": the cap takes that theme colour (keyface/keyFace.ts specialKind). */
  special?: SpecialKey;
  /** Device-wide base lighting, rendered across the full cap below labels. */
  backgroundFill?: string;
  fillAnim?: {
    name: "led-blink" | "led-breathe";
    periodMs: number;
    delayMs?: number;
  };
  staged?: boolean;
  selected?: boolean;
  /** Zone-hover emphasis; on the keymap, where a dragged key will land. */
  highlight?: boolean;
  /** The key being carried away by a drag or a keyboard move: drawn faded. */
  lifted?: boolean;
  /** Uses the behavior whose row is hovered in the library: GLIDE's pulsing usage ring. */
  usedBy?: boolean;
  /** A paste would overwrite it (pointing at the clipboard bar's Paste): a dashed accent outline. */
  pasteTarget?: boolean;
  /** A light could go here (a lock's own key on the Status tab): a dashed outline. */
  suggested?: boolean;
  /** Member of the current bulk selection. */
  inSelection?: boolean;
  /** Not paintable / not interactive right now. */
  disabled?: boolean;
  /** Drawn as the real board under its lights (GLIDE's lit view): a light
   *  keycap with grey legends, and its LED's colour as a glow, animated as the
   *  LED's effect is. No `led`: an unlit cap. */
  lit?: {
    led?: string;
    /** Light (POM) keycaps rather than dark ones. */
    pale?: boolean;
    anim?: KeyDecor["fillAnim"];
  };
  /** Bump to replay the paint pop animation. */
  popNonce?: number;
}

export interface EncoderDecor {
  selected?: boolean;
  staged?: boolean;
  label?: string;
}

export interface PointingDeviceDecor {
  selected?: boolean;
  staged?: boolean;
  /** What the pad does on the open layer, drawn inside it as GLIDE does (ui/shared/canvas/PadLegend.tsx). */
  legend?: PadLegendView;
  /** It has no part in what the board shows now, and why ("no lights"): drawn faint, and nothing to click. */
  aside?: string;
}

/** A touchpad's legend: its mode's icon and word, the button it uses or the
 *  keys it presses, the sentence for its tooltip, and "click to configure". */
export interface PadLegendView {
  kind: PointingModeKind | null;
  word: string;
  button: MouseButton | "none" | null;
  keys: boolean;
  summary: string;
  hint: string;
}
