# 0131. The type check redoes only what changed

**Status:** Accepted

## Context

Every push waits for `npx tsc -b`. It checked the whole app each time, about 20 s on 2 cores, even when nothing had changed: `incremental` was not set, so TypeScript kept no record of the files it had already checked.

## Decision

- **`incremental` is on** in `tsconfig.app.json` and `tsconfig.node.json`. The record is kept in `node_modules/.tmp/`, so it is never committed.
- **A first run stays about 20 s, and we accept that.** It has nothing to build on: a new checkout, a session after `npm ci`, and CI, which does not keep the record between runs.

## Alternatives

- Keep the record between CI runs: one more cache to look after, for seconds in a job nobody waits at the keyboard for.

## Consequences

- Measured on 2 cores: 20 s for a first run, 0.3 s with nothing changed, 5 s after a small edit in `src/ui/TopBar.tsx`. An edit to a type many files use takes longer.
- An error is still reported on every run until it is fixed.
- `npm run measure` times a full check (`--force`), so its number does not show this gain.
- If a result looks wrong, delete `node_modules/.tmp/` and run it again.

## Kept true by

`tsconfig.app.json`, `tsconfig.node.json`
