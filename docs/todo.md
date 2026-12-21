# Todo

The one list of what is left. Grouped by what it makes better; within a group, the best value for the effort first. Each item: why, where, done when, size (S a day or less, M a few days, L more than a week or several PRs). Why the architecture items matter: `docs/architecture-evaluation.md`. What GLIDE has that is not ported: the feature table, `docs/glide-parity.md`.

How to use it: take one item per PR and remove it in that PR, with its progress notes. Only what is left is listed, so a number you do not see is done (`git log`). Numbers are stable: an item keeps its number until it is removed, and a new item takes the next free number, 87 at the last count. A decision goes in an ADR, not here. No log of what shipped.

## Architecture

73. **Each board defined once.** Why: a board is its profile, a simulated board with tables of its own and an offline board (the Go60's borrows the Glove80's). Where: `model/boards/`, `session/mock/`, `session/offline/`. Done when: the simulated and offline boards are built from the profile, and a test opens a profile alone as a simulated board, a new layout and on every screen. M, before item 49.
74. **The state grouped by owner.** Why: 28 fields and 50 action kinds, the lighting reports flat, capacities the capabilities hold, one action per draft-edit kind and nine for busy. Where: `model/workbench-state.ts`, `workbench/reducer.ts`, `src/test/state.ts`. Done when: the state is the layout (`base`, `want`, `basedOn`, `history`), `notes`, `reports`, `link` and `view`, with about 20 action kinds, in the seven steps of `docs/plans/reviewer-points.md`. L. S1 in #175, S2 in #176, S3 in #177, S4 in #178, S5 in #182, the first third of S6 in this PR (ADR 0085). Left: the rest of S6 (the lighting and pointing edits to `wantSet` from `workbench/io-drafts.ts`, `workbench/reduce-lighting.ts`, `workbench/reduce-settings.ts`; the reads `draftStored`, `realtimeStored`, `pointingReloaded` to `read` from `workbench/draft/send.ts`, `workbench/io-layers.ts`, `workbench/realtime.ts`, `workbench/io-settings.ts`) and S7 (the side panel's busy message and the Bluetooth card's report through `io`, so screens dispatch only `view`).
83. **`model/` as the bottom layer.** Why: files in `model/` take domain types from `session/types.ts` and image and patch types from `sync/`, so the session interface's types reach pure code and no boundary rule covers `model/`; `model/workbench-state.ts` calls itself an interim home (`docs/plans/reviewer-points.md`, point 14). Where: `session/types.ts`, `model/`, `model/workbench-state.ts`, `model/history.ts`, `src/architecture/boundaries.ts`. Done when: those domain types live in `model/` and the session imports them, the workbench's own types live in `workbench/`, and a boundary rule says `model/` imports only `model/` and the wire seam, with an empty baseline. M, after 74.

## Tests and speed

22. **Try it in a browser and on a keyboard.** Why: several keys selected, picking keys, the effects gallery, exact timing, Try out, whole-row writes, imports and Live's own send have run only on the simulated boards. Where: a checklist in `tests/` or `docs/specs/`. Done when: each is tried on a Glove80 and the findings are items here. M.
78. **A real keyboard's answers, replayed.** Why: nothing in CI has seen a real keyboard; the simulated board is checked against itself. Where: `session/contract.ts`, a recording session and a replaying one. Done when: a contract run on a Glove80 is kept as a transcript and the contract and round-trip tests run on it in CI. M, with item 22.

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

45. **The older combo editor.** Why: Behaviors → Combos is the only place to choose action or position matching and see every combo. Where: `ui/advanced/CombosTab.tsx`, the keymap's combo focus. Done when: what it does moves to the keymap and the tab is gone. M.
48. **WebMCP behind a flag.** Why: an assistant calls what a click calls. Left: only the WebMCP adapter and its flag, offering `catalog()` and `queries()` (`workbench/calls.ts`, `workbench/queries.ts`). M.

## Parked

49. **More RMK keyboards.** Waits on a conversation with colonelpanic8 about upstreaming the fork's Rynk additions: `docs/more-rmk-keyboards.md`.
