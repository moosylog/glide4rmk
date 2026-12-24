# The session

The one interface to a keyboard (`src/session/types.ts`, `RynkSession`): the transports (WebHID, Web Bluetooth, Web Serial, the desktop and Android apps), the simulated boards (`src/session/mock/`) and layout files (`src/session/offline/`) all implement it. A layout file opens on the board it is for (ADR 0034); a new layout is the board's template file from its profile, opened the same way and named `untitled-<board>.toml` (`openOfflineLayout`, ADR 0067). Decisions: ADR 0002 (capabilities and typed errors), 0012 (the write path above it).

## What it promises

The promises every session keeps are listed once, as checks, in `src/session/contract.ts` (`SESSION_CONTRACT`):

- **The capabilities are stable:** read twice, they are the same; screens resolve them once, at connect.
- **The keymap has the shape the capabilities give:** every layer, each rows × cols keys, row-major; the default layer is one of them; every layer has metadata; every encoder can be read on every layer.
- **The tables are sized as said:** combos, morse and forks have exactly the slots the capabilities count.
- **Bluetooth as counted:** the connection reports exactly the host profiles the capabilities count, then the dongle's if there is one, and the selected one is among them; a keyboard without Bluetooth counts and reports none.
- **The lighting tables as sized:** the scene table and the rule table each hold no more than the capacity their status reports, and as many as it says; a scene names a layer the keyboard has, and a key has at most one scene cell per layer.
- **The other half said:** asked about its other half's lights, a keyboard answers current, behind or unlinked, or says nothing; one in one piece says nothing, and one without lighting fails the read as unsupported (ADR 0064).
- **Pointing where it is:** a keyboard with pointing reads a configuration whose counts fit its lists.
- **The prior-idle time is one setting:** the behavior timing and the behavior options report the same value (where the keyboard has the options; a layout file keeps it once; the simulated boards keep it once too, whichever is written).
- **What is missing says so:** a keyboard without lighting fails its lighting reads as unsupported (`isUnsupportedError`), never with made-up values; so does a keyboard without a scene table, a rule table or pointing, for that surface, and one on standard RMK for its combos, layer names and behavior options (ADR 0130).
- **Writes read back as written** (checked only when asked, and put back afterwards): a row, without touching the other rows; a combo, morse or fork slot, without touching the others; the behavior timing; the macro region; another Bluetooth profile selected (and one past the last refused; any refused without Bluetooth), never over a Bluetooth link, which it would drop; the pointing configuration written back as read, its revision moved on, only where the keyboard has pointing (a promise may ask the keyboard whether it applies: `appliesTo(caps, session)`).

In a file workspace the simulated board keeps each effect's saved value
separate from its firmware default. For example, Keyfall's Gravity ranges
from 0 to 3 and defaults to 0. Opening a layout with Gravity set to 1 keeps
that value on the next save.

## Another version

While Rynk is 0.x both sides must speak exactly the same version. A keyboard that speaks another one does not open: the handshake fails with a `VersionMismatchError` (`errors.ts`), and the start screen or the reconnect message says which of the two to update, in both voices (`src/ui/shared/connect-error.ts`).

## A key it does not know

On standard RMK a sticky key comes under the number of a key of the fork's (`src/session/link-keys.ts`, ADR 0132). The session gives it as `Unknown`, with what the client read, and writes it back as the same bytes; a page of keys that holds one is read again key by key. One the client cannot read fails the read with an `UnreadableKeyError`, which the start screen and the reconnect message say in both voices.

## After a drop

A session remembers that its link dropped (`disconnected`) and tells a handler that registers afterwards; opening a bundle fails when the link closed partway, so the retry runs again. Sessions that cannot drop (files, simulated boards) leave it out.

`src/session/recovery.ts` (ADR 0110) retries (`reconnect.ts`), then waits. A provider that can tell that its keyboard is back (`awaitReturn`) reconnects by itself; the workbench meanwhile stays in Draft with a Reconnect button. The overlay shows the attempts and has Cancel; a failure's reason shows over the workbench (`src/ui/ReconnectStatus.tsx`). WebHID gives an open 5 s, and a newer link on the same device retires the older one. WebHID finds the keyboard among the granted devices on every attempt, and notices another Rynk keyboard plugged in meanwhile; when it cannot settle on one, Reconnect opens the browser's chooser.

After any reconnect the serial number is compared with the dropped keyboard's. The same one carries on. Another one waits for "Open it" (a fresh read; the drafts stay apart, by serial) or "Keep editing" (it is closed, the workbench stays in Draft, not connected). Nothing is written to a keyboard before it is accepted.

## Checking a keyboard

- **In the tests:** `src/session/contract.test.ts` runs every promise on each simulated board (Glove80, ortho 60, stub 48, plain 36 without RGB, Bluetooth or pointing, standard 42 with only standard RMK's commands) and on the Glove80 and Go60 layout files and a Glove80 file without lighting or pointing, then the whole list with writes, and checks that the writes left the keyboard as it was.
- **On a real keyboard, by hand:** in the browser's console, `localStorage.setItem("rynk:contract", "1")`, reload and connect; then `await rynkContract()` checks the read-only promises and `await rynkContract({ writes: true })` the writes too (each puts back what it changed). The results are printed as a table: kept, broken (with why) or skipped. A new board's firmware is checked against the same list.

## Transcripts

A contract run can be kept and replayed (ADR 0091). `recordSession` (`src/session/record-session.ts`) wraps any session and writes each request and its answer to a transcript (`src/session/transcript.ts`: board, firmware label, `kind`, whether it wrote, one call per line); `replaySession` (`src/session/replay-session.ts`) is a session that answers from one, in the order recorded, and fails a request that is not the next one with what was asked and what the transcript has. `src/session/transcript.test.ts` replays each kept transcript in `src/session/transcripts/` through the whole contract, and checks that the simulated Glove80 still answers as its transcript says (refresh it on purpose with `UPDATE_TRANSCRIPTS=1`). `recordRun` records any run on a session; the round trip of `sync/round-trip.ts` is kept the same way (`src/session/transcripts/glove80-simulated-round-trip.json`, ADR 0093). On a real keyboard, `await rynkRecord({ writes: true })` (with the `rynk:contract` flag) runs the contract and returns the transcript as text.

## Files

`src/session/types.ts`, `bundle.ts` (what an open produces: `ConnectedBundle`), `contract.ts`, `contract-flag.ts`, `transcript.ts`, `record-session.ts`, `replay-session.ts`, `errors.ts`, `link-keys.ts`, `unsupported.ts`, `reconnect.ts`, `recovery.ts`; transports in `webhid/`, `webbluetooth/`, `webserial/`, `native/`, `native-ble/`, and their shared core `link-session.ts` with its parts by topic (`link-watchdog.ts`, `link-keymap.ts`, `link-lighting.ts`, `link-lighting-reads.ts`); `mock/`, `offline/`; `src/ui/device/useContractHandle.ts`.

## Tests

`src/session/contract.test.ts`, `transcript.test.ts`; `src/workbench/prior-idle.test.ts` (a prior-idle time of 0 through a TOML file on the plain fixture and the Glove80; the plain 36 has no file); `errors.test.ts`; `standard-link.test.ts` (the real client against RMK's own frames); `link-session.test.ts`, `link-session.session.test.ts`; `src/session/mock/mock.test.ts`.

## Known limits

- The contract is checked on a real keyboard only by hand; CI replays only the simulated Glove80's transcript until a keyboard's is kept (todo 78, 22).
- The lighting tables are checked for size and for saying so when absent, not yet for a write read back; nor is the split link, the matrix or the effect program.
