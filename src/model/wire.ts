// The layout's and the keyboard's types, as the app names them (ADR 0129).
// They are written out here, in model/wire/, and are ours: today they have the
// shapes of the Rynk package generated from RMK (src/vendor/rynk-wasm, ADR
// 0033), and they stay as they are when RMK changes. Only the session's
// protocol files import that package; when a generated type takes another
// shape, the compiler fails there, and there it is translated
// (src/architecture/boundaries.ts, `wire-types-through-the-seam`). A type the
// app starts to use is added by hand. Screens go one step further and use the
// names in model/action-types.ts, model/lighting-types.ts and
// model/device-state.ts. Types only.

export type * from "./wire/behaviors";
export type * from "./wire/device";
export type * from "./wire/keys";
export type * from "./wire/lighting";
export type * from "./wire/lighting-replication";
export type * from "./wire/lighting-rules";
export type * from "./wire/pointing";
