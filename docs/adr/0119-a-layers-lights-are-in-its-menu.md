# 0119. A layer's lights are in its menu

**Status:** Accepted

**History:** Amends ADR 0068 and 0100.

## Context

Colors ended in a list of every layer, the same layers the left list shows, with Edit on the keys, Copy to… and Clear… on each. Under it the budget line spoke of cells and styles at all times, and How layers light stood open.

## Decision

- **No second layer list.** "Copy lights to…" and "Clear lights…" are in each layer's ⋮ menu in the left list, only where the layer has lights. Same operations, confirmations, messages and Guard path. Edit on the keys goes: picking the layer in the list does it.
- **A slot the list does not show** can still hold lights (a file, another tool). Colors names it and offers Clear lights…; it is not offered as a copy target.
- **The budget on Colors** shows from 80% of either limit, in plain words; over a limit the red line stays as it was. RGB Studio's line is unchanged.
- **How layers light** (and the lights kept in this browser) is closed until opened.

## Alternatives

- Showing unused slots in the left list when they have lights: the list is also where layers are moved, renamed and deleted, which an unused slot has none of.

## Consequences

- How many lights the firmware has built in per layer is no longer listed; "Why it looks like this" still names them for a key.

## Kept true by

`src/ui/properties/LayerLightsSection.test.tsx`, `src/ui/properties/LayerLightsSection.click.test.tsx`, `src/ui/every-light-removed.click.test.tsx`.
