# 0120. The effects' settings are at the left of the Lights panel

**Status:** Accepted

**History:** Amends ADR 0100 and 0109.

## Context

On Effects a large switch, palette, speed and every setting of both effects stood among the cards, far from them or between them. An effect's color setting showed twice: under the palette and again in its settings.

## Decision

- **Left column, Effects only**, under Lights and Brightness: a low Effects switch naming what runs (the Lights switch is as low), palette and speed, then "{effect} only" with Defaults and its color as "Color", once. "More settings" (closed) has Effect brightness, then the first effect's other settings under "{effect} only".
- **The second effect's settings are with its cards**, under "Second effect: {name}".
- **Where the panel is stacked** (below `lg`, or beside the board) the same group is above the cards: at the left it would push the tabs off the screen.
- **The switch stays**: None for the first effect is not off while a second effect runs. A card of either slot switches the effects on.
- The firmware's setting names are shown as they are, except a color's.

## Alternatives

- Hiding the second copy of the group with CSS instead of placing one: two sets of the same controls in the page.

## Consequences

- Effect brightness, which both effects share, is in "More settings" before any effect's own heading.

## Kept true by

`src/ui/lighting/LightsEffects.test.tsx`, `src/ui/lighting/LightsEffects.click.test.tsx`.
