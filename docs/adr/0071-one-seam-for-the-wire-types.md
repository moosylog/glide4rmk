# 0071. One seam for the wire types

**Status:** Accepted

**History:** Accepted. Todo 72 (`docs/plans/reviewer-points.md`, point 4).

## Context

The Rynk wire types come from a package generated from the flake (`src/vendor/rynk-wasm`, ADR 0033), which changes whenever RMK or the Rynk protocol does. 85 production files imported it directly, from `model/` to `workbench/`, so a renamed or reshaped wire type could reach any of them. Screens already had seams of their own (`model/action-types.ts`, `model/lighting-types.ts`, `model/device-state.ts`).

## Decision

- **`src/model/wire.ts` is the one file outside `src/session/` that imports the package,** and only its types (`export type *`). Everything else outside the session, tests included, takes wire types from it. A renamed Rynk type is an alias there, and the compiler finds the rest.
- **`src/session/` imports the package directly:** it speaks the protocol, loads the WASM and calls it.
- **The boundary test says so:** `wire-types-through-the-seam` (`src/architecture/boundaries.ts`) fails on any other import of the package, test files included, but for the WASM loader of the tests (`src/test/wasm.ts`, which `src/test/setup.ts` runs before every test file; the tests that loaded the WASM again themselves no longer do). Screens still import neither the package nor the seam (`ui-never-imports-wire-types`); the domain takes wire types only in `domain/sources.ts`, now through the seam; operations build on no `vendor/` at all.

## Alternatives

- Named re-exports, one per type used (154 names): a list to keep in step by hand, which a new Rynk type would have to join before anything could use it.
- One seam per layer: several files to change for one renamed type.

## Consequences

- A Rynk change outside the session is one file and what the compiler then names.
- Values from the package (a function, a constant) cannot pass the seam; outside the session there are none, and a new one belongs in the session.

## Kept true by

`src/architecture/boundaries.test.ts`
