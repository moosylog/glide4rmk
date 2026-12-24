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
- Lighting's part came first (`src/ui/shared/canvas/part.ts`, `src/ui/lighting/useLightsOnCanvas.tsx`; the order of a press: `src/ui/keymap/canvasPresses.ts`). The behavior hover, touchpads, appearance and the clipboard followed; what several of them give is put together in `src/ui/keymap/canvasParts.ts`, in the order `KeymapCenter.tsx` lists them.
- Where each kind lives: shared parts in `src/ui/shared/` (the canvas, key faces, messages and themes among them), a feature in any other folder of `src/ui/`, the shell in `src/ui/` itself (`Workbench.tsx`, `TopBar.tsx`, `BoardEditor.tsx`, which puts the key editor and the lights together).
- Keymap and lighting import each other one way: the keymap shows the lights, lighting stands on its own. Other features still import each other both ways; each pair gets a rule when it is separated.
- The rest is todo 111.

## Kept true by

`src/architecture/boundaries.test.ts`, with an empty baseline: `shared-parts-stand-alone`, `features-never-import-the-shell` and `lighting-never-imports-keymap` in `src/architecture/boundaries.ts`. `src/architecture/file-size.test.ts` for size. The canvas's parts and the narrow reads: review.
