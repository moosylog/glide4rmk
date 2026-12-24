# 0124. The keyboard's own pages live in Properties

**Status:** Accepted

## Context

A connected keyboard had a page of its own (battery, Bluetooth, firmware, reset) beside Layout properties, with rows nobody acted on (session, transport, a keyboard picture, "What it can do"), and nothing showed how much more fits.

## Decision

- **One window, "Properties"**, with two groups of tabs: Layout (Details, Room, Timings, RGB Studio) and, only with a keyboard attached, Keyboard (This keyboard, Test keys).
- **The top bar's Keyboard button stays** and opens This keyboard. There is no keyboard area or page any more.
- **This keyboard** shows only what the keyboard has: batteries, firmware, Bluetooth profiles (numbered from 1), Follow the cable; About, Advanced and Reset are folded. Its parts draw, and read the keyboard, once opened.
- **Test keys** is the key tester, with the live view folded under "What the keyboard is doing now".
- **Device settings stay immediate** (ADR 0056); the tab says so.
- **Esc and a click outside do not close the window** during a key test, a firmware install or a reset; the key test takes every key press.

## Alternatives

- Keep the page and only trim it: two places for "about my keyboard".

## Consequences

- A new device setting goes in This keyboard, inside the fold it belongs to, and asks capabilities whether to show.

## Kept true by

`src/ui/properties/ThisKeyboardSection.click.test.tsx`, `src/ui/properties/TestKeysSection.click.test.tsx`, `src/ui/properties/PropertiesWindow.click.test.tsx`
