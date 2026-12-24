# 0110. Reconnect finds the keyboard again

**Status:** Accepted

## Context

USB reconnect often failed on Windows. The WebHID backend kept the `HIDDevice` it had connected and reopened it, but Chromium is expected to give a new object after a replug or a reboot. Once the retries ran out, nothing listened for the keyboard.

## Decision

- WebHID asks `getDevices()` on every attempt and matches vendor ID, product ID, name and the Rynk usage. With none like that, it takes the one other Rynk keyboard that appeared since the drop.
- It never guesses between several: with several matches, or when two alike were there at connect, the user chooses (the very same object is still taken). WebHID shows no serial number, so nothing else tells them apart before opening.
- The firmware's serial number settles it after opening, on every transport: `session/recovery.ts` compares it with the dropped keyboard's. Another one is adopted only after "Open it" in "This is a different keyboard", then from a fresh read; its draft and the dropped one's stay apart, each under its own serial.
- "Keep editing" closes it. `holdDevice` puts back which device the provider looks for, WebHID never takes the refused one again without the chooser, and the dropped keyboard is still listened for.
- `session/recovery.ts` owns what follows a drop: the retries, then waiting for the provider's `awaitReturn` or the user's Reconnect. When the provider says `needsChoice`, that click opens the chooser before anything is awaited.
- Nothing hangs unseen: opening the device has a time limit, the overlay has Cancel (a late session is closed), and the reason for a failure shows in the workbench.
- Screens see only the session interface. `needsChoice` and `awaitReturn` are WebHID's alone; Web Serial, Bluetooth and the apps reconnect as before and get the same serial check.

## Consequences

A browser that does not keep the permission across a replug fires no `connect` and lists nothing; Reconnect then opens the chooser. Two identical keyboards need a choice every time. A keyboard that was plugged in all along is not offered by itself. Firmware that gives two keyboards one serial number would have them taken for one.
