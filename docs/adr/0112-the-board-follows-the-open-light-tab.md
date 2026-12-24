# 0112. The board shows only the open tab's lights

**Status:** Accepted

## Context

ADR 0099 had the board show everything the keyboard would: effects, key colors and status lights on top of each other, with a switch for what is on the keyboard now and buttons that pretend a condition. To a non-technical person the lights overlapped and it was not clear what a tab changes.

## Decision

- The board shows what you want, sent or not. There is no "On the keyboard now".
- It shows one kind of light, the open tab's: the effects and background; the key colors; or the status lights.
- Amended: each light shows with its own effect and timing (steady, blink, breathe), not steady as first decided, so the board looks as the keyboard will. Its phase need not match the keyboard's clock. A timing number shows as it is typed.
- Status lights set on the layer are all lit, in their on color (a battery light: the color above its level). There is no "Show as if". The keyboard's built-in lights show as they match its state.
- Brightness and lights off apply on every tab.

## Alternatives

- Keep the whole picture and add a switch to isolate a kind: one more thing to understand.

## Consequences

The board no longer shows how the kinds cover each other; "Why is this key lit?" still says it.

## Kept true by

`src/workbench/lights-shown.test.ts`
