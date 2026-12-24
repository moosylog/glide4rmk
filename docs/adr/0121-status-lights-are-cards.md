# 0121. A status light is a card, for the layer shown

**Status:** Accepted

**History:** Amends ADR 0101 and 0109.

## Context

"Shows" (ADR 0101) set a light on a key chosen first, in a row of small buttons, with a list below. People who do not know the rule table could not tell which lights exist, which are set, or change a colour later.

## Decision

- **One card per light** on the Status tab, for the layer shown only: the three locks on top, the rest under Advanced. The app never changes the layer shown.
- **A set card only chooses its key.** An empty card goes on the key chosen on the board, else on the next key clicked.
- **The light is edited in the panel's left column** (below the cards where the panel is stacked): colours with reset, more keys, delete.
- **A light is recognised by its conditions**, never by its colours (`model/lighting/status-match.ts`), so a recoloured light stays on its card.
- **One change, one Undo step**: the operation `set_status_lights` writes the rule table and takes the key colours under new lights.
- **A replaced light is named** in a message.

## Alternatives

- A card click assigns to whatever is selected: clicking through the cards would then copy lights.

## Consequences

- Paint and "Shows" are gone from Status; a rule no card owns is edited in the rule table.

## Kept true by

`src/ui/lighting/LightsStatusTab.click.test.tsx`, `src/ui/lighting/LightsEditor.click.test.tsx`.
