# 0086. A production deploy is started by hand

**Status:** Accepted

## Context

Every merge into master built the site and deployed it to Cloudflare (`deploy.yml`, on `push`), so what went live was whatever was merged last, and the same workflow published the WASM clients (ADR 0082). A merge should not decide when production changes.

## Decision

- **Merging starts no site build and no deploy.** `.github/workflows/deploy.yml` has only `workflow_dispatch`. Its input is the commit to deploy (`sha`, full or short): it must be on master (`git merge-base --is-ancestor`), it is checked out detached, typechecked, tested and built, and the run confirms that `HEAD` is that commit before `wrangler deploy` uploads `dist` to the `glide4rmk` Worker, tagged with the commit.
- **The input is data.** It reaches the shell through `env`, is matched against hex digits first, and is never part of a script's text.
- **A real deploy runs only from master's workflow**; a `dry_run` input does everything but the upload (`wrangler deploy --dry-run`) and runs from any branch, so a change to the workflow is tried without going live. Cloudflare's token and account id are read only by the upload step.
- **One deploy at a time, never cancelled half-way** (`concurrency`, `cancel-in-progress: false`); the old run-cancelling rule was for merges close together.
- **Publishing the WASM clients stays automatic** in its own workflow (`wasm.yml`, on a push to master): it builds nothing of the site and deploys nothing.
- The checks (`checks.yml`: typecheck, lint, tests, build, browser smoke) run on every push to `master` and on any pull request.

## Consequences

Going live is one deliberate click: Actions, Deploy GLIDE4RMK to production, Run workflow, a commit. A commit older than the WASM action (ADR 0082) cannot be deployed this way. Anything outside this repository that deploys on a push (a Cloudflare Git integration, say) is not governed by it and must be off.

## Kept true by

`.github/workflows/deploy.yml`, `.github/workflows/wasm.yml`.
