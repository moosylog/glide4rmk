# 0106. Friendly is the default voice

**Status:** Accepted

## Context

ADR 0006 and 0040 left the default open and started in RMK's words. Someone new to keyboards read Morse, Forks and key addresses like "LH C5R4" first.

## Decision

- A browser with no saved choice speaks Friendly (`DEFAULT_WORDING`). A saved choice stays as it is; "Reset settings to default" goes to Friendly.
- A key is named by its place ("Left hand · row 3, column 2"), not by its board code, on every screen. Flows and layout files keep the codes.
- The tests' setup saves RMK, so screen tests keep the shorter words; `ui/terms.test.ts` pins the default.

## Consequences

- Friendly words are longer. The top bar gave up its active-layer chip (the layer list shows it), the battery (now in the connection chip's menu) and the layout file button (now in Settings).

## Kept true by

`src/ui/shared/terms.test.ts`, `src/ui/keymap/KeyHoverCard.test.tsx`
