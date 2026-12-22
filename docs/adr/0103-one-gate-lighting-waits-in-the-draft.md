# 0103. One gate: lighting waits in the draft

**Status:** Accepted; amended by 0111

**History:** Amends ADR 0019 (its lighting exception is gone). Amended by ADR 0111: Try out is removed.

## Context

The lights, brightness, background and effects had their own saving rule: an Apply button, and with Settings' "RGB Apply" on, a write to the keyboard even in Draft. Using Lights, the owner could not tell what was saved: keys waited for Send, the switch beside them did not, and a picked effect was lost when the panel closed before Apply.

## Decision

**Draft means nothing is written.** A lighting pick is stored as it is made: in Draft it waits for Send and Undo takes it back, like a key. The lighting Apply buttons and the "RGB Apply" setting are gone.

**Live writes at once**, the lights and effects through the writer in `workbench/realtime.ts`: one write in flight, never two within 250 ms, the latest value wins, a failed write is put back.

**A slider is stored when it is let go** (`ui/lighting/Slider.tsx`), in both modes: while it is dragged the board and the effect cards show the value and nothing is written, so a drag is one Undo step and, in Live, one flash write.

Try out is unchanged: it goes to the keyboard at once and is never stored.

## Alternatives

- Keep Apply in Live only: two ways to save on one screen.

## Consequences

- To see a change on the keyboard in Draft: Send, or Try out, or Live.
- A colour picker's own sliders are not covered: a picked key colour goes in Live after the usual pause (ADR 0022).

## Kept true by

`src/workbench/realtime.test.ts`, `src/ui/lighting/LightsEditor.click.test.tsx`
