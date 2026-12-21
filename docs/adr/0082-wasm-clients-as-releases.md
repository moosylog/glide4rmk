# 0082. The WASM clients are a release named by their key

**Status:** Accepted

**History:** Accepted. Todo 79. The `ci/vendor-wasm-out` branch stays as the fallback.

## Context

A session without Nix took the WASM clients from one branch, `ci/vendor-wasm-out`, which holds only the clients of master's flake and is force-pushed. A clone, fork or session without that branch could not run a test, and the branch says nothing about clients for another flake.

## Decision

- **Master's WASM workflow (`.github/workflows/wasm.yml`, run by every merge; ADR 0086) publishes the clients as a release whose tag is `wasm-` and the WASM key** (`scripts/wasm-key.mjs`, the hash of `flake.nix`, `flake.lock` and `nix/`), with one asset, `wasm-clients.tar.gz` (both clients and `WASM_KEY`). It publishes only when that release is missing; it is a prerelease, never "latest", so the repository's releases page is not about it.
- **The newest five are kept**; older ones are deleted with their tags. A checkout of an older flake falls back to the branch.
- **`scripts/setup-session.sh` takes the release that matches the checkout's key**, checks the `WASM_KEY` inside it, and otherwise uses the branch as before, warning when the branch's clients come from another flake.

## Alternatives

- Only the branch: single-sourced, and a fork or a fresh clone without it cannot test.
- One release with an asset per key: the key would have to be found by listing assets, and pruning would edit a release instead of deleting one.
- The short key in the tag: shorter, but a tag that is the whole key needs no lookup and cannot collide.

## Consequences

- A fresh clone with no Nix and no `ci/vendor-wasm-out` branch runs the setup and then the tests, as long as its flake is one of the last five master built.
- A branch that changes the flake still needs Nix, or tests against master's clients with the warning.

## Kept true by

`.github/actions/wasm/action.yml` (publish and prune), `scripts/setup-session.sh` (the key check), the WASM workflow on master.
