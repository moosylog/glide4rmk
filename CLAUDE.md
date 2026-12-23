@AGENTS.md

## Sessions

`AGENTS.md` holds the rules; this adds how a session runs.

- Start with `scripts/setup-session.sh`. It copies the WASM clients CI built into `src/vendor/` and runs `npm ci` when the lock file changed; run again, it does nothing it need not. If it warns that the clients were built from another flake, say so in your report: tests then run against clients that may not match.
- Tests: `npm run t -- <paths>` (failures and totals only), `npm run t:related -- <files>` (only the tests that import the files you changed), or `npx vitest run`. `npm test`, `npm run build` and `npm run dev` first check the WASM clients; without Nix that only works when `src/vendor/` has them, so run the setup first.
- Before you push: `npx tsc -b`, `npx oxlint`, and the tests for what you changed; the whole suite before a large change.
- Work goes straight to `master`: commit and `git -c push.negotiate=true push origin master`, no branch, no pull request. One change per commit, with the `docs/todo.md` item it does removed in that same commit. Several items in one session: one commit each, pushed in order.
- Checks (`check` and `e2e`) run on every push to `master`, after the push, so run `npx tsc -b`, `npx oxlint` and the tests for what you changed (the whole suite for core layers) before you push. Poll `commits/<sha>/check-runs` for both; if one fails, fix it with the next commit at once, since the production deploy is by hand (ADR 0086) and nothing ships from a red `master`.
- Read in batches: the "Read first" files of an item in one or two calls, not one file at a time.
- Docs on every change: a decision gets an ADR with a `**Status:**` line, then `npm run docs` (never edit the ADR table; on a conflict in it, take either side and run `npm run docs`). Remove the `docs/todo.md` item in the commit that does it, with its step in `docs/plans/reviewer-points.md` and the point in `docs/architecture-evaluation.md` it settles, so those pages list only what is left; fix the `todo N` mentions of it in other docs and comments (`src/architecture/docs.test.ts` fails on a doc that names a missing item). No "done" log and no line counts in the docs. A renamed or removed file, ADR or todo item: fix the docs that name it (`src/architecture/docs.test.ts`).
