# 0125. Screens are divided by feature

**Status:** Accepted

## Context

The layers below the screens are kept apart by tests; nothing governs imports inside `ui/`, about half the app's code. Shared parts and whole screens sit loose in one folder, features import each other both ways (keymap and lighting), and the keymap canvas handles every feature in one component, so work on lighting, the clipboard or a touchpad lands in the same file.

## Decision

- **Three kinds of screen code.** Shared parts (the kit, icons, words, the workbench context, row menus, panes, preferences), features (a folder each), and the shell that puts features together. Shared parts import no feature and no shell; a feature does not import the shell.
- **The canvas is composed.** A feature gives the keymap canvas its own part: what it adds to a key's look, what a press does, its menu entries, its bar. The canvas combines the parts, and the order in which they claim a press is written in one place.
- **Narrow reads.** A feature reads the workbench through hooks named for what it needs, as `useDevice` and `useBusy` do, added as each feature is separated.
- **Rules come one at a time**, in `src/architecture/boundaries.ts`: the violations are fixed first, then the rule is added, so the baseline stays empty.
- **Moving code changes nothing a person sees.**

## Alternatives

- Rewrite the screens: a large change to what works, with no safe middle.
- Split by size only: the file limit already holds, and smaller files that all know each other change together just the same.

## Consequences

- A new canvas feature is a part of its own, not another branch in the canvas.
- Imports from one feature to another become a decision to make, not an accident.
- Lighting's part came first (`src/ui/canvas/part.ts`, `src/ui/lighting/useLightsOnCanvas.tsx`; the order of a press: `src/ui/keymap/canvasPresses.ts`). The behavior hover, touchpads, appearance and the clipboard followed; what several of them give is put together in `src/ui/keymap/canvasParts.ts`, in the order `KeymapCenter.tsx` lists them. The rest is todo 110 and 111.

## Kept true by

`src/architecture/file-size.test.ts` for size. The import rules join `src/architecture/boundaries.test.ts` with todo 110; until then, review.
