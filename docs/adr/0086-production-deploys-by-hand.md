# 0086. A production deploy is started by hand

**Status:** Accepted

## Context

Every merge into master built the site and deployed it to Cloudflare (`deploy.yml`, on `push`), so what went live was whatever was merged last, and the same workflow published the WASM clients (ADR 0082). A merge should not decide when production changes.

## Decision

- **Merging starts no site build and no deploy.** `.github/workflows/deploy.yml` has only `workflow_dispatch`. Its one commit input (`sha`, full or short) is optional: empty means the latest master, an older commit rolls back. The commit must be on master (`git merge-base --is-ancestor`); the run waits for Checks (`checks.yml`, called with that commit: typecheck, lint, tests, build, browser smoke) to pass on it, then checks it out, builds it and confirms that `HEAD` is that commit before `wrangler deploy` uploads `dist` to the `glide4rmk` Worker, tagged with the commit.
- **The input is data.** It reaches the shell through `env`, is matched against hex digits first, and is never part of a script's text.
- **A real deploy runs only from master's workflow**; a `dry_run` input does everything but the upload (`wrangler deploy --dry-run`) and runs from any branch, so a change to the workflow is tried without going live. Cloudflare's token and account id are read only by the upload step.
- **One deploy at a time, never cancelled half-way** (`concurrency`, `cancel-in-progress: false`); the old run-cancelling rule was for merges close together.
- **Publishing the WASM clients stays automatic** in its own workflow (`wasm.yml`, on a push to master): it builds nothing of the site and deploys nothing.
- The checks (`checks.yml`: typecheck, lint, tests, build, browser smoke) run on every push to `master` and on any pull request, and on the commit of every deploy.

## Consequences

Going live is one deliberate click: Actions, Deploy GLIDE4RMK to production, Run workflow. A commit older than the WASM action (ADR 0082), or one that does not pass today's Checks jobs, cannot be deployed this way. Anything outside this repository that deploys on a push (a Cloudflare Git integration, say) is not governed by it and must be off.

## Kept true by

`.github/workflows/deploy.yml`, `.github/workflows/wasm.yml`.
