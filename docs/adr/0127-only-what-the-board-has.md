# 0127. A keyboard is offered only what it has

**Status:** Accepted

**History:** Accepted. Builds on ADR 0037 (board facts), 0054 (what a screen offers) and 0083.

## Context

On a board without a touchpad or lights, some screens still spoke of MoErgo's things: a Flow about Magic keys, the MoErgo application revision under About, "Looks & lighting". The layer menu also had its own rule for when layers may move, which asked for a touchpad that the write path no longer asked for, so Move and Delete were greyed out on such a board.

## Decision

- **One rule for moving layers:** the side panel asks `unsafeToRewrite` (`workbench/io-layers.ts`), as the io does.
- **A Flow about the Magic layer says so** (`needs_magic_layer`) and is listed only where the board's profile has one. A layer a person named Magic on another board does not count.
- **A board's profile names the source its firmware's application is built from** (`appSource`); About shows that pin and RMK's, and no other.
- **Words follow the lights:** without any, the Flows category reads "Looks", and hints do not mention lighting. The category's name in a `.flows` file stays.

## Alternatives

- `keyboards = ["glove80", "go60"]` on the Flow: a second list of the boards that have a Magic layer.

## Consequences

- A new board with a Magic layer or its own firmware source says so in its profile, nowhere else.

## Kept true by

`src/ui/sidepanel/layers-plain-board.click.test.tsx`, `src/operations/flows/flows.test.ts`, `src/operations/flows/browse.test.ts`
