# Todo

The one list of what is left. Grouped by what it makes better; within a group, the best value for the effort first. Each item: why, where, done when, size (S a day or less, M a few days, L more than a week or several PRs). Why the architecture items matter: `docs/architecture-evaluation.md`. What GLIDE has that is not ported: the feature table, `docs/glide-parity.md`.

How to use it: take one item per PR and remove it in that PR, with its progress notes. Only what is left is listed, so a number you do not see is done (`git log`). Numbers are stable: an item keeps its number until it is removed, and a new item takes the next free number, 105 at the last count. A decision goes in an ADR, not here. No log of what shipped.

## Architecture

102. **The write-path guard covers every file outside `session/` and `sync/`.** Why: `src/architecture/live-writes.ts` scans only `workbench/io-*.ts`; a write call in `workbench/host.ts`, `workbench/draft/`, `operations/` or `ui/` would not be seen. With the guard's own pattern the rest of `src/` has only the two allowed parts (`io-device.ts`, `io-try-out.ts`), so widening finds nothing today. Where: `src/architecture/live-writes.ts`, `src/architecture/live-writes.test.ts`. Done when: the test scans every non-test file outside `session/`, `sync/` and `test/`, keeps the two exceptions, and fails on a new write call with an empty baseline. S. Verdict: do next.

## Tests and speed

101. **Cut the whole-suite time (second half).** Why: the first half is done (all cores, the threads pool and the module cache on disk in `vite.config.ts`: the whole suite 239 s to 127 s on 2 cores in this workspace, 118 s on a second run), but `npm run t:related -- src/workbench/reducer.ts` still runs 159 of the 348 files and takes 109 s, 88% of the whole suite, because the files it keeps are the screen tests, each of which imports the whole app (`ui/Workbench` alone takes about 0.6 s per file; importing is 67 s of the summed time, the tests 96 s). Every session and every push pays this. Where: the imports of `src/test/mount.tsx` and `src/test/mount-host.tsx`, `src/test/setup.ts` (two wasm modules compiled per file), `vite.config.ts` (the `test` block). Done when: the whole suite takes under 120 s on 2 cores on a first run, with every test still run, and `t:related` on a core file takes under 75% of the whole suite (lowered from half: half is out of reach while each screen test imports the whole app). M. Verdict: do now.
103. **A property test for the write path.** Why: `sync/plan.ts` and `sync/round-trip.ts` are tested by fixtures; no test in the repo generates its input, so "writes only the difference" and "reads back what was wanted" hold for the cases someone thought of. Where: `src/sync/`, `src/test/image.ts` (`layout()`). Done when: a test with a seeded generator makes pairs of small images on the simulated Glove80 and checks, for each, that after `syncTo` the read-back equals the wanted image, that planning again gives no step, and that no item equal to its current value is written. M. Verdict: do next.
104. **One command for the measurements.** Why: refreshing the dated Measurements took about a dozen separate commands (lines per layer, churn, biggest files, cycles with and without type imports, the suite, `t:related`, CI times). Where: a script in `scripts/`, `package.json`, the "To measure again" paragraph of `docs/architecture-evaluation.md`. Done when: one `npm run` command prints every row of the Measurements table and the paragraph names it. S. Verdict: do next.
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
97. **Help lines under the tap timing fields.** Why: GLIDE explains each hold-tap setting in one line and shows its flavors as buttons; `TimingFields.tsx` is bare rows and a select. Where: `ui/behaviors/editor/TimingFields.tsx`, `ui/terms.ts` (both voices). Done when: each field has a line, the decision mode is buttons with a line each, and both editors show them. S.
98. **Tap timing: the common settings first, the rest under More settings.** Why: GLIDE shows the hold time and the flavor and folds the rest; ours lists all ten rows at once. Where: `ui/behaviors/editor/TimingFields.tsx`. Done when: the mode and the hold time come first, the rest open under "More settings", and a field that is set keeps it open. S.
99. **Say what a timing number may be.** Why: GLIDE shows "Allowed: 0–5000" and a red line that blocks Apply; ours clamps the field to 0–5000 and says nothing. Where: `ui/behaviors/editor/TimingFields.tsx`, `model/morse-timing.ts`. Done when: the range is shown, an out-of-range value gets a red consequence-first line, and Apply is blocked with a reason. S.
100. **"Used on N keys" for tap patterns and tap timing profiles.** Why: the Fork editor says how many keys use it; the tap pattern and profile editors do not, so deleting or changing one is blind. Where: `ui/behaviors/editor/ForkSummary.tsx` as the model, `MorseEditor.tsx`, `ProfileEditor.tsx`, `workbench/wanted.ts` for the count. Done when: both editors show the count, in both voices. S.
95. **Read what GLIDE changed on canvas, side panel, top bar and Layout properties.** Why: `scripts/glide-since.sh` cannot find those four rows' commits in the shallow clone of `glide-src`. Where: `docs/glide-parity.md`; run `git -C ../glide-src fetch --depth=3000 origin main` first. Done when: each row's commit is set and what GLIDE changed since is ported or listed. S.

## Product


## Parked

49. **More RMK keyboards.** Waits on a conversation with colonelpanic8 about upstreaming the fork's Rynk additions: `docs/more-rmk-keyboards.md`.
