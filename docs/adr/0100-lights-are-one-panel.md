# 0100. Lights are one panel on the board

**Status:** Accepted

**History:** Amends ADR 0016, 0068 and 0099. Its tabs are amended by ADR 0109.

## Context

With the Lights panel complete (ADR 0099), Layout properties' four lighting tabs, the sun button's two entries and the key editor's Key lighting tab did the same things a second time (`docs/plans/rgb-ux.md`).

## Decision

- **The four lighting tabs go**: RGB Overview, Layer lights, Status lights and RGB Effects. Layout properties keeps Details, Firmware options, RGB Studio and Insights.
- **One way in** (`ui/lighting/openLights.ts`): every caller that opened a lighting tab opens the panel at All, Key, Status or Advanced.
- **The key editor's Key lighting tab is a way in**, not a second editor: it shows Lights with that key.
- **The sun button only shows and hides** the lights on the Keys view.
- **Lights is offered for any lighting**, with LEDs or without, so nothing a tab did is lost on a board without them.
- The Overview's list of sources is not rebuilt: "Why it looks like this" answers it for a key, and each source is removed where it is set.

## Alternatives

- Keeping the tabs beside the panel: two places for one setting, the confusion the plan set out to remove.

## Consequences

- Clearing every layer's lights at once, or every status light, is now one at a time.

## Kept true by

`src/ui/every-light-removed.click.test.tsx`, `src/ui/lighting/LightsEditor.click.test.tsx`, `src/ui/every-screen.test.tsx`.
