# Todo

The one list of what is left. Grouped by what it makes better; within a group, the best value for the effort first. Each item: why, where, done when, size (S a day or less, M a few days, L more than a week or several PRs). Why the architecture items matter: `docs/architecture-evaluation.md`. What GLIDE has that is not ported: the feature table, `docs/glide-parity.md`.

How to use it: take one item per PR and remove it in that PR, with its progress notes. Only what is left is listed, so a number you do not see is done (`git log`). Numbers are stable: an item keeps its number until it is removed, and a new item takes the next free number, 87 at the last count. A decision goes in an ADR, not here. No log of what shipped.

## Architecture


## Tests and speed

22. **Try it in a browser and on a keyboard.** Why: several keys selected, picking keys, the effects gallery, exact timing, Try out, whole-row writes, imports and Live's own send have run only on the simulated boards. Where: a checklist in `tests/` or `docs/specs/`. Done when: each is tried on a Glove80 and the findings are items here. M.
78. **A real keyboard's answers, replayed.** Why: nothing in CI has seen a real keyboard; the simulated board is checked against itself. Where: `session/record-session.ts` and `session/replay-session.ts` record and replay a contract run (ADR 0091); the kept transcripts are in `src/session/transcripts/`, run by `session/transcript.test.ts`. Done when: a contract run on a Glove80 is kept as a transcript and the contract and round-trip tests run on it in CI. M, with item 22.
    Left: record a Glove80 by hand (`rynkRecord({ writes: true })` with the `rynk:contract` flag, USB), keep it in `src/session/transcripts/` and add it to `KEPT` in `session/transcript.test.ts` (a keyboard's transcript needs only the replay test, not the drift one); likewise its round trip (`recordRun` with `runRoundTrip`, `sync/round-trip.ts`; it needs a handle like `rynkRecord` in `ui/device/useContractHandle.ts`) next to `sync/round-trip.test.ts`'s. Where the simulated Glove80 answers differently, that is a new item here.

## GLIDE parity

In the order to build them. GLIDE's files for each are in `docs/glide-parity.md` and GLIDE's `docs/specs/`.

27. **More GLIDE Flows.** Why: shift dance, symbol and number-row layers, mouse keys, app switcher, emoji, programmer punctuation, macOS ↔ Windows swap. Where: `flows/shared/`. Done when: each is ported as people ask (S each), or by item 26.
    Item 26's run (`docs/specs/operations-and-flows.md`) finds these wanted and surviving; the shift dance, app switcher and emoji ones do not read as they are.
    - Symbol layer (`symbol-layer`). S.
    - Number-row symbols (`number-row-symbols`). S.
    - Programmer punctuation (`programmer-punctuation`). S.
    - macOS ↔ Windows swap (`macos-windows-swap`). S.
    - Mouse keys (`mouse-emulation`), without the slow and fast layers' pointer speeds. S.
30. **Key colours, labels and icons.** Why: an imported GLIDE layout loses its key decorations (`config/decorations.ts`). Where: beside the keys, as labels and add-ons (ADR 0020, 0028); the canvas. Done when: decorations round-trip and show on the canvas. M.
32. **Printing and pictures.** Why: a cheat sheet per layer. Where: key faces (`ui/keyface/`); GLIDE `dev/ui/printSheet.jsx`. Done when: print and PNG for a layer. M, after item 30.
33. **Board conversion with your own mapping.** Why: Convert to Go60 moves keys only by the built-in map. Where: Layout properties, `model/boards/`. Done when: the mapping can be edited and saved. M.
34. **Theme editor.** Why: your own colours. Where: `ui/theme/themes.ts`. Done when: a theme can be made, undone and saved, with contrast warnings. M.
35. **A layout's language.** Why: symbol layers converted for another typing language. Where: `ui/locale.ts`, an operation. Done when: the top bar shows and changes it. M.
38. **Other-layout conversion.** Why: bring a layout from another keyboard. Where: a parser per format. Done when: one format other than MoErgo's opens. L.

## Product


## Parked

49. **More RMK keyboards.** Waits on a conversation with colonelpanic8 about upstreaming the fork's Rynk additions: `docs/more-rmk-keyboards.md`.
79. **Combo trigger without a physical key, and the chord window.** Why: the removed Combos tab (ADR 0092) could add an action that sits on no key as a trigger of an action-matching combo, and linked to the chord window setting; combo focus has neither. Where: `ui/keymap/ComboEditor.tsx`, `ui/keymap/useComboFocus.ts`, `model/combos.ts` (`toggleComboKey` takes a key and its action), `ui/keymap/SlotPicker.tsx`. Done when: an action-matching combo in focus can take a trigger picked from the key picker, and the editor links to Layout properties' combo timeout. S.
