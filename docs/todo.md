# Todo

The one list of what is left. Grouped by what it makes better; within a group, the best value for the effort first. Each item: why, where, done when, size (S a day or less, M a few days, L more than a week or several PRs). Why the architecture items matter: `docs/architecture-evaluation.md`. What GLIDE has that is not ported: the feature table, `docs/glide-parity.md`.

How to use it: take one item per PR and remove it in that PR, with its progress notes. Only what is left is listed, so a number you do not see is done (`git log`). Numbers are stable: an item keeps its number until it is removed, and a new item takes the next free number, 96 at the last count. A decision goes in an ADR, not here. No log of what shipped.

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
33. **Board conversion with your own mapping.** Why: Convert to Go60 moves keys only by the built-in map. Where: Layout properties, `model/boards/`. Done when: the mapping can be edited and saved. M.
34. **Theme editor.** Why: your own colours. Where: `ui/theme/themes.ts`. Done when: a theme can be made, undone and saved, with contrast warnings. M.
35. **A layout's language.** Why: symbol layers converted for another typing language. Where: `ui/locale.ts`, an operation. Done when: the top bar shows and changes it. M.
38. **Other-layout conversion.** Why: bring a layout from another keyboard. Where: a parser per format. Done when: one format other than MoErgo's opens. L.
88. **Flows that decorate.** Why: `auto-decorate` and `magic-key-style` write colours and labels into a layout file; a Flow runs on the keyboard's image, so what they write is not in `state.notes.decorations`. Where: `workbench/flows.ts`, `operations/flows/`, `src/test/glide-flows.test.ts` (their outcome), `model/decorations.ts`. Done when: a Flow can set a key's decoration as an operation, and both run. M.
89. **More of GLIDE's print options.** Why: the sheet prints one layer in the light theme; GLIDE also prints several layers on a page, picks the paper and direction, shows combos, explains the symbols and prints in black and white. Where: `ui/print/PrintHost.tsx`, `ui/print/LayerSheet.tsx`; GLIDE `dev/core/print/` (the plan and the paint). Done when: a print dialog offers the ones worth having (ADR 0096 lists what is left out). S.
90. **Check the picture in a real browser.** Why: `makePicture` (`ui/print/PrintHost.tsx`: SVG with its colours written in, drawn on a canvas, `toBlob`) cannot run in happy-dom, so only its pure parts are tested (`ui/print/picture.test.ts`). Where: `tests/e2e/smoke.spec.ts`. Done when: the smoke test saves a layer as a picture and the PNG has the size and a non-blank middle. S.
91. **Finish the Fork editor after GLIDE's Mod-Morph editor.** Why: the sentence is there; the rest of GLIDE's reading is not (`docs/plans/glide-interface-study.md`). Where: `ui/behaviors/editor/ForkEditor.tsx`, `ForkSentence.tsx`, `ForkEditor.click.test.tsx`, `model/fork-draft.ts` (`withHeldGroup` takes a side), the `fork.*` words in `ui/terms.ts`, `docs/specs/ui/behaviors.md`. Done when: a held modifier can be left, right or either side in the sentence; the editor opens on a one-line summary with a description and how many keys use it; the card says "With Shift held"; used up / passed on is one chip per held modifier. S.
92. **Check my layout: urgency before mechanism.** Why: GLIDE sorts findings as "Fix these first", "Worth a look", "Tidy up", each with a lead line; ours lists "Broken references", "Unreachable layers" (study, Check my layout). Where: `ui/check/CheckLayoutWindow.tsx`, `ui/check/format.ts`, the words in `ui/terms.ts`, `docs/specs/ui/check-layout.md`; GLIDE's Check my layout spec and `dev/ui/modals.jsx`. Done when: the three headings and the lead line show in both voices, the mechanism groups under them. S.
93. **Compare GLIDE's hold-tap builder with the tap pattern and profile editors.** Why: the study read the mod-morph pair only; hold-tap is the same kind of match. Where: GLIDE `dev/ui/holdTapBuilders.jsx`, `dev/ui/builderInputs.jsx`; ours `ui/behaviors/editor/MorseEditor.tsx`, `ProfileEditor.tsx`. Done when: a section in the study page says what to take, and an item per gap. S.
94. **Layout properties: does it keep a draft?** Why: GLIDE marks changed sections, says "Changes are not applied yet" and asks on leaving (study, Layout properties). Where: `ui/properties/LayoutProperties.tsx`, `DetailsSection.tsx`; GLIDE `docs/specs/ui/layout-properties.md`. Done when: the study page says what ours does, and either an item for the difference or none is needed. S.
95. **Read what GLIDE changed on canvas, side panel, top bar and Layout properties.** Why: `scripts/glide-since.sh` cannot find those four rows' commits in the shallow clone of `glide-src`. Where: `docs/glide-parity.md`; run `git -C ../glide-src fetch --depth=3000 origin main` first. Done when: each row's commit is set and what GLIDE changed since is ported or listed. S.

## Product


## Parked

49. **More RMK keyboards.** Waits on a conversation with colonelpanic8 about upstreaming the fork's Rynk additions: `docs/more-rmk-keyboards.md`.
