// The words of the behavior editors' parts (ui/behaviors/editor/), in both
// voices. Part of the one table in ./terms.ts.

import type { Term } from "./terms";

const both = (word: string): Term => ({ technical: word, friendly: word });

export const BEHAVIOR_TERMS = {
  // A tap and a hold, as a macro step and a tap pattern name them.
  "word.tap": both("Tap"),
  "word.hold": both("Hold"),
  // A tap pattern's taps and holds in words (ui/behaviors/editor/morse-words.ts).
  "morse.tap1": both("Single tap"),
  "morse.tap2": both("Double tap"),
  "morse.tap3": both("Triple tap"),
  "morse.taps": both("{count} taps"),
  "morse.holds": both("{count} holds"),
  "morse.thenHold": both("{taps}, then hold"),
  "morse.pattern": both("Taps and holds"),
  "morse.sends": both("{pattern} sends"),
  "morse.add": both("Add a pattern (up to {max})"),
  "morse.descriptionHint": both("What does it do? e.g. Esc, Ctrl when held"),
  "profile.descriptionHint": both("What is it for? e.g. Home row mods"),
} as const satisfies Record<string, Term>;
