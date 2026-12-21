@AGENTS.md

## Sessions

`AGENTS.md` holds the rules; this adds how a session runs.

- Start with `scripts/setup-session.sh`. It copies the WASM clients CI built into `src/vendor/` and runs `npm ci` when the lock file changed; run again, it does nothing it need not. If it warns that the clients were built from another flake, say so in your report: tests then run against clients that may not match.
- Tests: `npm run t -- <paths>` (failures and totals only), `npm run t:related -- <files>` (only the tests that import the files you changed), or `npx vitest run`. `npm test`, `npm run build` and `npm run dev` first check the WASM clients; without Nix that only works when `src/vendor/` has them, so run the setup first.
- Before you push: `npx tsc -b`, `npx oxlint`, and the tests for what you changed; the whole suite before a large change.
- One change per branch, named by kind (`feat/…`, `fix/…`, `docs/…`, `ci/…`), from `master`, with a pull request against `master`. Merge only when asked.
- Several items in one session: branch each from `master` and open its PR without waiting for the one before to merge; while CI runs, work on the next. Rebase only when two PRs conflict.
- Merging, when asked: `gh pr merge <n> --auto --merge` marks a PR to merge itself once "check" and "e2e" pass, so nobody waits on CI. Without auto-merge on the repository, merge with the REST endpoint once both pass.
- Push a PR whole, once: every push restarts its CI. The PR removes the `docs/todo.md` item it does, in that same push.
- Read in batches: the "Read first" files of an item in one or two calls, not one file at a time.
- Docs on every PR: a decision gets an ADR with a `**Status:**` line, then `npm run docs` (never edit the ADR table; on a conflict in it, take either side and run `npm run docs`). Remove the `docs/todo.md` item in the PR that does it, with its step in `docs/plans/reviewer-points.md` and the point in `docs/architecture-evaluation.md` it settles, so those pages list only what is left; fix the `todo N` mentions of it in other docs and comments (`src/architecture/docs.test.ts` fails on a doc that names a missing item). No "done" log and no line counts in the docs. A renamed or removed file, ADR or todo item: fix the docs that name it (`src/architecture/docs.test.ts`).
