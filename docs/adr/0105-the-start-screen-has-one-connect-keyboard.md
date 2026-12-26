# 0105. The start screen has one Connect keyboard

**Status:** Accepted

## Context

A first visit was met with "WebHID", "Web Serial" and "Rynk", and one card for each, before knowing which to press.

## Decision

- **One card, "Connect keyboard"**, for the first way that works here, in the registry's order (`session/index.ts`): the desktop app's USB, then WebHID, Web Serial, Web Bluetooth.
- **Every other way is under "More ways to connect"**, with those this browser cannot use and what each needs. When none works, the reasons are shown outright.
- **Words for the cable or radio**, not the browser's API, the same in both voices (`ui/terms-connect.ts`). The one exception: the cable's hint names the firmware it needs, "RMK Rynk", on purpose.

- **"Try without a keyboard"** opens the first board's starting layout (the Glove80's, three layers with lights, nothing for Check to say) as a file named "Example layout". No simulated board is switched on for it: the production build carries none.

## Consequences

- A keyboard on standard RMK firmware (Web Serial) is one click further, under More.

## Kept true by

`src/ui/ConnectScreen.test.tsx`
