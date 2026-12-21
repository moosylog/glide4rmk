// How a fork names the modifiers it holds: in the computer's names, with the
// side when only one is held ("Left Shift"). Shared by the sentence, the
// summary and the "With Shift held" card.

import type { Fork } from "../../../model/action-types";
import { heldGroups, type HeldSide } from "../../../model/fork-draft";
import { modifierLook } from "../../keyface/modifiers";
import type { Os } from "../../preferences";

/** A modifier's word, with its side when only one is held: "Left Shift". */
export function sidedWord(word: string, side: HeldSide | undefined): string {
  return side === "left" ? `Left ${word}` : side === "right" ? `Right ${word}` : word;
}

/** The held modifiers as words, "Shift" or "Left Alt". */
export function heldWords(fork: Fork, os: Os): string[] {
  return heldGroups(fork.match_any).map(({ group, side }) => sidedWord(modifierLook(group, os).word, side));
}
