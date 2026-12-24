# Todo

The one list of what is left. Grouped by what it makes better; within a group, the best value for the effort first. Each item: why, where, done when, size (S a day or less, M a few days, L more than a week or several commits). What GLIDE has that is not ported: the feature table, `docs/glide-parity.md`.

How to use it: take one item at a time and remove it in the commit that does it, with its progress notes. Only what is left is listed, so a number you do not see is done (`git log`). Numbers are stable: an item keeps its number until it is removed, and a new item takes the next free number, 112 at the last count. A decision goes in an ADR, not here. No log of what shipped.

## Tests and speed

22. **Try it in a browser and on a keyboard.** Why: several keys selected, picking keys, the effects gallery, exact timing, whole-row writes, imports and Live's own send have run only on the simulated boards. Where: a checklist in `tests/` or `docs/specs/`. Done when: each is tried on a Glove80 and the findings are items here (a contract run is kept as a transcript, item 78). M.
    Also look on the keyboard: whether the Background colour can be seen at all (the effect layer paints every LED, so hide the setting if not); why the owner saw the second effect stay None (not reproduced on the simulated boards; copy the Device diagnostics lighting line, which reports the slot); and have someone who does not know the app colour a key, pick an effect and make a battery light.
78. **A real keyboard's answers, replayed.** Why: nothing in CI has seen a real keyboard; the simulated board is checked against itself. Where: `session/record-session.ts` and `session/replay-session.ts` record and replay a contract run (ADR 0091); the kept transcripts are in `src/session/transcripts/`, run by `session/transcript.test.ts`. Done when: a contract run on a Glove80 is kept as a transcript and the contract and round-trip tests run on it in CI. M, with item 22.
    Left: record a Glove80 by hand (`rynkRecord({ writes: true })` with the `rynk:contract` flag, USB), keep it in `src/session/transcripts/` and add it to `KEPT` in `session/transcript.test.ts` (a keyboard's transcript needs only the replay test, not the drift one); likewise its round trip (`recordRun` with `runRoundTrip`, `sync/round-trip.ts`; it needs a handle like `rynkRecord` in `ui/device/useContractHandle.ts`) next to `sync/round-trip.test.ts`'s. Where the simulated Glove80 answers differently, that is a new item here.

107. **`tsc -b` is slow.** Why: a full type check takes 17 s on 2 cores (12 s in mid-December), and every push waits for it. Where: `tsconfig*.json`, `tsc -b --extendedDiagnostics`; `npm run measure` times it. Done when: under 12 s, or the cause is known and accepted in an ADR. S.

## Screens that change alone

Decided in ADR 0125. In order; none changes what a person sees.

108. **Take lighting out of the keymap canvas.** Why: `ui/keymap/KeymapCenter.tsx` holds every feature's look, press, menu and bar, and lighting is the largest. Where: `ui/keymap/KeymapCenter.tsx`, `ui/lighting/`; lighting gives the canvas its part, reading the workbench through its own hook. Done when: the canvas names no paint, lit view or status card, the order a press is claimed in is written in one place, and the existing click tests pass unchanged. M.
109. **The canvas's other features, the same way.** Why: clipboard, touchpads, appearance and the behavior hover are still branches in the canvas. Where: `ui/keymap/KeymapCenter.tsx`, `ui/clipboard/`, `ui/pointing/`, `ui/behaviors/`; after 108, one feature per commit, keeping its shape only if it read well. Done when: the canvas only selects, moves and combines parts. M.
110. **Import rules inside `ui/`.** Why: nothing stops a shared part importing a feature, or two features importing each other. Where: `src/architecture/boundaries.ts`; the shared parts move to a folder of their own. Done when: shared parts import no feature or shell, and keymap and lighting import each other one way at most, with the baseline still empty. M.
111. **The kit holds what repeats.** Why: most buttons, selects and dialogs are written out in place, so a change of look is made in many files. Where: `ui/kit.tsx` and the screens. Done when: icon button, menu button, select and dialog are in the kit where they repeat; screens move over as they are touched. M.

## GLIDE parity

In the order to build them. GLIDE's files for each are in `docs/glide-parity.md` and GLIDE's `docs/specs/`.

35. **A layout's language.** Why: symbol layers converted for another typing language. Where: `ui/locale.ts`, an operation. Done when: the top bar shows and changes it. M.
38. **Other-layout conversion.** Why: bring a layout from another keyboard. Where: a parser per format. Done when: one format other than MoErgo's opens. L.
89. **More of GLIDE's print options.** Why: the sheet prints one layer in the light theme; GLIDE also prints several layers on a page, picks the paper and direction, shows combos, explains the symbols and prints in black and white. Where: `ui/print/PrintHost.tsx`, `ui/print/LayerSheet.tsx`; GLIDE `dev/core/print/` (the plan and the paint). Done when: a print dialog offers the ones worth having (ADR 0096 lists what is left out). S.
95. **Read what GLIDE changed on canvas, side panel, top bar and Properties.** Why: `scripts/glide-since.sh` cannot find those four rows' commits in the shallow clone of `glide-src`. Where: `docs/glide-parity.md`; run `git -C ../glide-src fetch --depth=3000 origin main` first. Done when: each row's commit is set and what GLIDE changed since is ported or listed. S.
    Also not yet compared with GLIDE: its hold-tap spec (`docs/specs/ui/behaviors.md` in glide-src) with our tap-timing editors, and the key picker tile by tile.
106. **Check my layout: dismiss a note, fix all.** Why: GLIDE has "Don't warn me about this" on a note, one button that fixes all that can be fixed, and a log of what it fixed. Where: `ui/check/`; its Check my layout spec in glide-src. Done when: both are there; a fix is only what needs no guessing. M.

## Parked

49. **More RMK keyboards.** Waits on a conversation with colonelpanic8 about upstreaming the fork's Rynk additions: `docs/more-rmk-keyboards.md`.
