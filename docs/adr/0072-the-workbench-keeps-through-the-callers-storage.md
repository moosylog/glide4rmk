# 0072. The workbench keeps the draft and the notes through the caller's storage

**Status:** Accepted

**History:** Accepted. Todo 81 (`docs/plans/reviewer-points.md`).

## Context

After the host (todo 70, `workbench/host.ts`), three things still happened only on the screen: keeping the draft per keyboard and offering it back (`DraftKeeper`), keeping the behavior labels (a label keeper) and the add-on modules and marked key groups (a notes keeper), each reading `localStorage` through `ui/settings.ts`; and building a Flow's environment, done in the Flows window and again in the test harness. A caller without the screens lost the notes of a layout file it opened and kept nothing.

## Decision

- **`workbench/keeping.ts`:** the host reads the notes a layout opens with (a file's own, whoever opens it; a connected keyboard's from the storage) and keeps the draft and the notes a moment after each change, through a `WorkbenchStorage` the caller gives (`read`/`write` by kind and keyboard serial). Without a storage nothing is kept. The draft from an earlier visit is offered back through `host.keeping.earlier()` until the caller settles it; nothing is kept over it before then. `host.end()` and `keeping.flush()` save what waits.
- **The screens' storage is `browserStorage`** (`ui/settings.ts`), under the same keys as before; no key is renamed. `DraftKeeper` only shows the offer, flushes on `pagehide` and unmount, and keeps the question before closing and Live's send when the page is hidden. The label and notes keepers are gone.
- **One Flow environment:** `flowEnvironmentOf` (`workbench/flows.ts`) builds it from the bundle, the capabilities and the notes; the host gives it (`host.flowEnvironment(jq)`), the Flows window and the harness use it, each with its own `jq`.

## Alternatives

- The storage keys in the workbench: they are the browser's, listed in one place in `ui/settings.ts`, and another caller keeps things elsewhere.

## Consequences

- A test or an assistant opening a layout file gets its labels, modules and key groups; one that gives a storage gets the kept draft and notes as the screen does.

## Kept true by

`src/workbench/keeping.test.ts`, `src/ui/draft/DraftKeeper.click.test.tsx`
