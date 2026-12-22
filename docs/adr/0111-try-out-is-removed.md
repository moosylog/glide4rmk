# 0111. Try out is removed: nothing lights the keyboard past Draft

**Status:** Accepted

## Context

"Try out (not saved)" (ADR 0024) wrote the keyboard's overlay at once, in Draft too. ADR 0103 left it that way. The user wants one gate with no way around it.

## Decision

- Try out, its "Keep these lights" and the chip that cleared left-over try-out lights are gone, with `lighting.overlay`, the overlay calls of the session and the simulated boards, and the overlay layer of the board's picture.
- Only device settings write past the write path (ADR 0056).

## Alternatives

- Offer Try out in Live only: in Live every change reaches the keyboard at once anyway.

## Consequences

- To see a change on the keyboard: Send, or Live.
- Overlay lights another tool or an older version left on the keyboard are not shown or cleared. The app's own were held in memory only (as its code and the wire types say; the firmware source was not checked), so a restart takes them off.

## Kept true by

`src/architecture/live-writes.test.ts`
