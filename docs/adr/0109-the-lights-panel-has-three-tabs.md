# 0109. The Lights panel has three tabs, named for what is in them

**Status:** Accepted; amended by 0113

**History:** Amends ADR 0100 and 0101. Amended by ADR 0113: one list of tabs; no Keys | Lights switch. The tabs are now Effects, Light colors and Status lights (RMK voice: Effects, Per-key RGB, Indicators), under the heading Lights (RGB); the names below are the ones first chosen.

## Context

"All", "Key" and "Advanced" did not say what was inside. The second effect hid under Advanced, and the status lights were split: "Shows" on Key, the rules under Advanced, and a click on a key left Status.

## Decision

- **Effects, Key colors, Status.** Advanced goes.
- **Effects**: both effects (the second closed until opened), effect settings, RGB Studio, the background.
- **Key colors**: a key's colour, Try out, each layer's lights.
- **Status**: what a key shows, "Show as if", the status lights set; the rules and built-in lights closed at the bottom. A click on a key stays on Status.
- **Paint belongs to its tab**: moving between Key colors and Status ends a brush that the other tab cannot show.

## Alternatives

- A fourth tab, "More", for what is left: another name that does not say what is inside.

## Consequences

- A status light is no longer set where a colour is; a key with one shows no colour chosen on Key colors, and "Showing: …" names it.

## Kept true by

`src/ui/lighting/LightsEditor.click.test.tsx`, `src/ui/lighting/LightsStatusTab.click.test.tsx`, `src/ui/every-light-removed.click.test.tsx`.
