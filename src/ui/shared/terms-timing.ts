// The one-line help under each tap timing field and under each decision mode
// (ui/behaviors/editor/TimingFields.tsx), in both voices (ADR 0006, 0040):
// technical says what RMK does with the setting, friendly what it feels like
// to type. Part of the one table in ./terms.ts.

import type { Term } from "./terms";

export const TIMING_TERMS = {
  "timing.placeholder": { technical: "keyboard's own", friendly: "Keyboard default" },
  // A timing with nothing set, in a few words (ui/shared/morse-profile.ts).
  "timing.inherits": { technical: "inherits global defaults", friendly: "Same as the keyboard default" },
  "timing.allowed": { technical: "Allowed:", friendly: "Anywhere from" },
  "timing.help.hold": {
    technical: "How long a key stays down before the press counts as a hold.",
    friendly: "Hold a key this long and it stops being a tap.",
  },
  "timing.help.gap": {
    technical: "The longest pause between two taps that still counts as one tap pattern.",
    friendly: "How quickly the next tap has to follow to belong with the first.",
  },
  "timing.help.quickTap": {
    technical: "Pressing again within this time after a tap repeats the tap instead of holding.",
    friendly: "Tap, then press and hold again within this time to keep repeating the tap.",
  },
  "timing.help.unilateral": {
    technical: "A hold followed by a key from the same hand resolves as a tap.",
    friendly: "If the next key is on the same hand, the key types its tap, which suits home-row mods.",
  },
  "timing.help.oppositeHold": {
    technical: "A hold resolves only when the next key is on the opposite hand.",
    friendly: "The key holds only when the next key is typed with the other hand.",
  },
  "timing.help.flow": {
    technical: "Right after another key, a hold-tap resolves as a tap (flow tap).",
    friendly: "While you type fast, the key types its tap instead of holding.",
  },
  "timing.help.idle": {
    technical: "How long typing must pause before flow tap lets a hold-tap hold again.",
    friendly: "How long you must stop typing before the key can hold again.",
  },
  "timing.help.retro": {
    technical: "A key released alone after the hold timeout still sends its tap.",
    friendly: "Held too long but pressed nothing else? It still types its tap.",
  },
  "timing.help.release": {
    technical: "The hold is decided when the other key is released, not when it is pressed.",
    friendly: "The key waits for you to let go of the next key before deciding.",
  },
  "timing.mode.default": {
    technical: "Follows the keyboard's default decision mode.",
    friendly: "Does whatever the keyboard does by default.",
  },
  "timing.mode.Normal": {
    technical: "The hold timeout alone decides; other keys do not change the result.",
    friendly: "Only the time you hold decides between tap and hold.",
  },
  "timing.mode.PermissiveHold": {
    technical: "Holds once another key is pressed and released while this one is down.",
    friendly: "Holds when you press and release another key before letting go.",
  },
  "timing.mode.HoldOnOtherPress": {
    technical: "Holds the moment another key is pressed while this one is down.",
    friendly: "Holds as soon as you press another key.",
  },
  "timing.mode.TapUnlessInterrupted": {
    technical: "Taps, unless another key is pressed in the meantime.",
    friendly: "Types its tap, unless you press another key first.",
  },
} as const satisfies Record<string, Term>;
