# 0101. A status light is set on the key

**Status:** Accepted; amended by 0121

**History:** Amends ADR 0100.

## Context

Using the Lights panel (ADR 0100), a key could not be told to show Caps Lock where its light is set: the Key tab had colours only, and the Status tab's one button made a red Caps Lock light without saying so. The rule table editor sat beside it, in words for experts.

## Decision

- **The Key tab has "Shows"**: Caps, Num and Scroll Lock, battery, battery bar (with several keys), Bluetooth, USB, and where the keyboard has them effects on/off and the lighting policy, each with its fields.
- **The Status tab lists** the shown layer's status lights (the key and what it shows), removes one, and keeps the setups in Flows. A row, or a key clicked on the board, opens the Key tab.
- **The rule table editor is under Advanced**, closed.

## Alternatives

- The fields on both tabs: two places for one setting.

## Consequences

- A rule that is not a key's own status light is seen only under Advanced; the Status tab says where.

## Kept true by

`src/ui/lighting/LightsEditor.click.test.tsx`, `src/ui/lighting/LightsStatusTab.click.test.tsx`.
