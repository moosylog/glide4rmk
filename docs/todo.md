# Todo

The one list of what is left. Grouped by what it makes better; within a group, the best value for the effort first. Each item: why, where, done when, size (S a day or less, M a few days, L more than a week or several commits). What GLIDE has that is not ported: the feature table, `docs/glide-parity.md`.

How to use it: take one item at a time and remove it in the commit that does it, with its progress notes. Only what is left is listed, so a number you do not see is done (`git log`). Numbers are stable: an item keeps its number until it is removed, and a new item takes the next free number, 119 at the last count. A decision goes in an ADR, not here. No log of what shipped.

## More keyboards, and an RMK that keeps changing

From the architecture review of 2026-12-24. In order: 115 is cheap and makes every later RMK change smaller; 116 to 119 open the app to other boards.

115. **CI watches RMK, not Claude.** Why: today a protocol change is found when the pin moves, in the middle of other work. Where: `.github/workflows/`; a weekly job that compares the protocol snapshots RMK keeps (its `rmk-types` crate, under `src/protocol/rynk/snapshots`) in standard RMK and in the fork with those at our pin. Done when: a change opens one issue listing the commands and shapes that changed, and no change opens nothing. S.
116. **The converter's changes live on a branch.** Why: `nix/patches/` holds about 7,200 lines of patches on moergo-rmk; each new pin can break them, and a patch of a patch is slow and expensive to edit. Where: `flake.nix`, `nix/patches/`; a branch of moosylog/moergo-rmk that the converter is built from, offered upstream in parts. Done when: no moergo-rmk patch is left in `nix/patches/` and the converter's output is the same on the fixtures. S to M.
117. **No code assumes two boards.** Why: the type `MoErgoBoard` ("glove80" or "go60") is in 11 production files; a file's board is found by its matrix size, and four of Atlas's thirteen boards with an RMK matrix are 5 x 12; an offline board must have LEDs, is always split, never has encoders and is made by MoErgo. Where: `src/model/boards/transfer.ts`, `src/config/document-board.ts`, `src/config/snapshot-transfer.ts`, `src/session/offline/board.ts`, `src/session/mock/from-profile.ts`, `src/model/boards/profile.ts`; the board ids in `src/architecture/board-facts.ts` come from the registry. Done when: a wired, unlit board with an encoder is one profile, opens offline and passes `src/session/mock/from-profile.test.ts`, with no other file changed. M.
118. **A layout file of our own.** Why: only MoErgo's formats exist, so any other board can be edited but not saved, opened or started offline. ADR 0004 decided on a versioned model of our own; there is no file for it yet. Where: a second codec beside MoErgo's in `src/config/adapters.ts`, written in TypeScript from the item records (`src/sync/kinds/`) and their JSON Schemas (ADR 0078): a version, the board's id and matrix, the stored items, the notes. Guard reads it back as it does the others (ADR 0036). Done when: every simulated board saves and opens again unchanged, a file of an older version still opens, and the Glove80 and Go60 keep their MoErgo formats. M, after 117.
119. **Board facts come from Atlas.** Why: the Glove80 and Go60 are kept by hand both here and in moosylog/atlas, and they already differ: the Go60's keys are drawn in different places and Atlas has no legend for 12 of them. Atlas's importer no longer runs on this repo, so nothing notices. Where: a script that writes one generated file under `src/model/boards/` from a pinned Atlas version (matrix, key places, legends, LEDs, USB identity, key groups, add-ons), committed, because Atlas is private and this repo is public; `src/model/boards/profiles/` keeps only what is about our firmware (limits, Magic layer, firmware downloads, user actions, file formats). First decide which Go60 drawing is right and add the 12 legends to Atlas. Done when: the hand-written tables for both boards are gone, Atlas's importer from this repo is removed, and a new board is an Atlas record plus at most a few lines here. M, after 117.
    Then add boards one at a time: seven others in Atlas already have both an RMK matrix and a USB identity (RoKi, Void40, LaLaPad Gen2, Elytra, Totemist, BottomLess59, NocFree). Their records are "approximate", so each is checked on a real board first, and each needs firmware built with Rynk.

## Tests and speed

22. **Try it in a browser and on a keyboard.** Why: several keys selected, picking keys, the effects gallery, exact timing, whole-row writes, imports and Live's own send have run only on the simulated boards. Where: a checklist in `tests/` or `docs/specs/`. Done when: each is tried on a Glove80 and the findings are items here (a contract run is kept as a transcript, item 78). M.
    Also look on the keyboard: whether the Background colour can be seen at all (the effect layer paints every LED, so hide the setting if not); why the owner saw the second effect stay None (not reproduced on the simulated boards; copy the Device diagnostics lighting line, which reports the slot); and have someone who does not know the app colour a key, pick an effect and make a battery light.
78. **A real keyboard's answers, replayed.** Why: nothing in CI has seen a real keyboard; the simulated board is checked against itself. Where: `session/record-session.ts` and `session/replay-session.ts` record and replay a contract run (ADR 0091); the kept transcripts are in `src/session/transcripts/`, run by `session/transcript.test.ts`. Done when: a contract run on a Glove80 is kept as a transcript and the contract and round-trip tests run on it in CI. M, with item 22.
    Left: record a Glove80 by hand (`rynkRecord({ writes: true })` with the `rynk:contract` flag, USB), keep it in `src/session/transcripts/` and add it to `KEPT` in `session/transcript.test.ts` (a keyboard's transcript needs only the replay test, not the drift one); likewise its round trip (`recordRun` with `runRoundTrip`, `sync/round-trip.ts`; it needs a handle like `rynkRecord` in `ui/device/useContractHandle.ts`) next to `sync/round-trip.test.ts`'s. Where the simulated Glove80 answers differently, that is a new item here.

107. **`tsc -b` is slow.** Why: a full type check takes 17 s on 2 cores (12 s in mid-December), and every push waits for it. Where: `tsconfig*.json`, `tsc -b --extendedDiagnostics`; `npm run measure` times it. Done when: under 12 s, or the cause is known and accepted in an ADR. S.

## Screens that change alone

Decided in ADR 0125. It changes nothing a person sees, and is done only when a file is touched anyway.

111. **The kit holds what repeats.** Why: most buttons, selects and dialogs are written out in place, so a change of look is made in many files. Where: `ui/shared/kit.tsx` and the screens. Done when: icon button, menu button, select and dialog are in the kit where they repeat; screens move over as they are touched. M.

## GLIDE parity

In the order to build them. GLIDE's files for each are in `docs/glide-parity.md` and GLIDE's `docs/specs/`.

35. **A layout's language.** Why: symbol layers converted for another typing language. Where: `ui/shared/locale.ts`, an operation. Done when: the top bar shows and changes it. M.
38. **Other-layout conversion.** Why: bring a layout from another keyboard. Where: a parser per format. Done when: one format other than MoErgo's opens. L.
89. **More of GLIDE's print options.** Why: the sheet prints one layer in the light theme; GLIDE also prints several layers on a page, picks the paper and direction, shows combos, explains the symbols and prints in black and white. Where: `ui/print/PrintHost.tsx`, `ui/print/LayerSheet.tsx`; GLIDE `dev/core/print/` (the plan and the paint). Done when: a print dialog offers the ones worth having (ADR 0096 lists what is left out). S.
95. **Read what GLIDE changed on canvas, side panel, top bar and Properties.** Why: `scripts/glide-since.sh` cannot find those four rows' commits in the shallow clone of `glide-src`. Where: `docs/glide-parity.md`; run `git -C ../glide-src fetch --depth=3000 origin main` first. Done when: each row's commit is set and what GLIDE changed since is ported or listed. S.
    Also not yet compared with GLIDE: its hold-tap spec (`docs/specs/ui/behaviors.md` in glide-src) with our tap-timing editors, and the key picker tile by tile.

## Parked

49. **The fork's Rynk additions in standard RMK.** Waits on a conversation with colonelpanic8: `docs/more-rmk-keyboards.md`. What this repo can do without it is 117 to 119.
