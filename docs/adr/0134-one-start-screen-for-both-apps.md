# 0134. One start screen for GLIDE for RMK and ZMK

**Status:** Accepted

## Context

GLIDE for ZMK and GLIDE for RMK looked different before a layout was open, and neither said which firmware it was for. A beginner should learn the screen once.

## Decision

- **The wordmark, the badge "for RMK keyboards", three cards, the footer**, and a how-to videos button. No subtitle, dividers or format hints. The badge "RMK" also sits in the top bar, on a phone too, and the tab is `GLIDE · RMK`.
- **One card** (`ui/StartCard.tsx`): Connect keyboard, Open a layout (`ui/OpenLayout.tsx`, the same card in the dialog, where it names the dialog), New layout, which opens in place to the keyboards.
- **Only the first card that works has the accent**: Connect, or Open where no way of connecting works; none while they load.
- **No greyed-out Open button**: it shows when the field has text. A download reads "Opening…" with Cancel.
- **"More ways to connect"** and the simulated boards stay under the three cards (ADR 0105).

This changes ADR 0105 ("Try without a keyboard" is gone: New layout needs no keyboard either), and keeps ADR 0067 and 0133 with new controls.

## Alternatives

- Keep each app's own screen and add only a badge: two screens to learn.
- A link to the other app: left out; each says which firmware it is for.

## Consequences

- A new layout is one click further.
- A change to this screen's words or order is made in both apps.

## Kept true by

`src/ui/ConnectScreen.test.tsx`, `src/ui/new-layout.click.test.tsx`, `src/ui/open-layout.click.test.tsx`
