# 0092. Combos are edited on the keyboard

**Status:** Accepted

**History:** Accepted. Todo 45; builds on ADR 0039 (a combo on the layers chosen).

## Context

Two screens edited combos: the keymap's Focus Mode (click keys on the board, pick the action, choose the layers) and Behaviors → Combos (a list, a trigger capture on a second board, a Save button). The older one was the only place to choose whether a combo finds its keys by place or by what they do, so people had to know both, and each change had to be made twice.

## Decision

- **One editor: Focus Mode.** The Behaviors area has no Combos section (`ui/advanced/CombosTab.tsx` is gone); the side panel lists every combo and opens one in Focus Mode.
- **Matching is chosen there.** The combo editor offers "by key position" and "by what keys type" (`combo-matching`). Switching keeps the action and the layers and carries the keys over (`comboWithMatching`, a pure rule in `model/combos.ts`): a place becomes the action on it on the layer shown, an action becomes the one key that does it. A key that cannot be placed without a guess is left out, and a toast says how many.
- **"What you want" sends combos to the keymap** (the place needs the keyboard's combos).

## Consequences

- The Behaviors → Combos section, the slot editor hook it alone used and its terms are removed.
- A trigger picked from the key picker (an action on no key) and the chord window link were only in the old tab; Focus Mode now has both: a combo that matches actions lists its triggers, takes one from the key picker (`toggleComboAction`, `ComboTriggers.tsx`) and links to Layout properties' combo timeout.
