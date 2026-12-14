// The one seam for the Rynk wire types. The generated package
// (src/vendor/rynk-wasm, built from the flake, ADR 0033) changes with RMK and
// the Rynk protocol; outside src/session/, which speaks the protocol, every
// file takes its types from here, so a renamed or reshaped Rynk type is one
// edit here (an alias) and the compiler finds the rest
// (src/architecture/boundaries.ts, `wire-types-through-the-seam`).
// Screens go one step further and use the names in model/action-types.ts,
// model/lighting-types.ts and model/device-state.ts. Types only.

export type * from "../vendor/rynk-wasm/rynk_wasm";
