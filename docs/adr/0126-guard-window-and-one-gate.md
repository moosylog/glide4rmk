# 0126. Guard is the window's name, and no layout change gets past it

**Status:** Accepted

**History:** Accepted. Builds on ADR 0011 (Guard), 0013 (one history, one gate) and 0124 (the keyboard in Properties).

## Context

The top bar had "Check", which read as a tool to run now and then, while GLIDE4RMK Guard, the thing that keeps a layout from being broken, had no place of its own. Live's writer for the lights and effects also edited what you want without Guard's judge: harmless with today's rules, which read keys and layers, but an exception to the promise. The top bar's Keyboard (Device) button opened a tab of Properties, which has its own button.

## Decision

- **The top bar says Guard**, and the window it opens is "GLIDE4RMK Guard". It lists what Guard finds, on demand.
- **The promise:** every change is a tested function, passes Guard and is one Undo step. Live's lights and effects now go through `judgedEdit` as Draft's do. Restoring a kept draft was judged but was no Undo step; it is one now. Two calls are left out on purpose: dropping the whole draft (back to what the keyboard holds), and notes set by hand (names, looks of keys), which cannot break a reference and are one Undo step.
- **A test holds it:** `workbench/one-gate.test.ts` names every io call; a new one does not type-check until it is listed as a change or as not one.
- **The Keyboard (Device) button is gone**: Properties is the way to the keyboard's own settings.

## Alternatives

- Keep "Check" for the window and "Guard" for the gate: two names for one protection.

## Consequences

- A new rule in `domain/guard.ts` acts on every change and shows in the window.

## Kept true by

`src/workbench/one-gate.test.ts`, `src/ui/check/CheckLayoutWindow.click.test.tsx`
