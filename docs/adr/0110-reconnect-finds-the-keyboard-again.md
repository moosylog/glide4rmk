# 0110. Reconnect finds the keyboard again

**Status:** Accepted

## Context

USB reconnect often failed on Windows. The WebHID backend kept the `HIDDevice` it had connected and reopened it, but Chromium is expected to give a new object after a replug or a reboot. Once the retries ran out, nothing listened for the keyboard.

## Decision

- WebHID asks `getDevices()` on every attempt and matches vendor ID, product ID, name and the Rynk usage.
- It never guesses: with several matches, or when two alike were there at connect, the user chooses (the very same object is still taken). WebHID shows no serial number, so nothing else tells them apart.
- `session/recovery.ts` owns what follows a drop: the retries, then waiting for the provider's `awaitReturn` or the user's Reconnect. When the provider says `needsChoice`, that click opens the chooser before anything is awaited.
- Nothing hangs unseen: opening the device has a time limit, the overlay has Cancel (a late session is closed), and the reason for a failure shows in the workbench.
- Screens see only the session interface. Both provider methods are optional; Web Serial, Bluetooth and the apps keep their behaviour.

## Consequences

A browser that does not keep the permission across a replug fires no `connect` and lists nothing; Reconnect then opens the chooser. Two identical keyboards need a choice every time.
