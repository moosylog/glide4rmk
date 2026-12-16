# 0083. An add-on is offered only where the firmware drives it

**Status:** Accepted

**History:** Accepted. Amends ADR 0028 and ADR 0081: an undriven module is no longer switched, drawn or explained.

## Context

ADR 0081 offered and drew the Glove80's touchpad modules although its RMK build has no driver for them, and explained that in a window. A person could switch on something that does nothing, and click a pad to read that there is nothing to set.

## Decision

- **A place is offered where its board's build drives it** (it has a `deviceId`) **and the keyboard has pointing** (`offeredAddOns`, `model/boards/add-ons.ts`). The profile's places decide; nothing names a board. The Go60's built-in places carry their ids (0 and 1).
- **Layout properties → Details → Add-ons** shows the offered places, and is gone when there are none.
- **Undriven modules are neither offered nor drawn, only kept.** A layout that fits one (a file's `hardware_modules`, a keyboard's by serial) keeps it exactly and saves it back: the file wins. The window that explained an undriven module is removed.
- A Flow's `board.extras` still come from what the layout fits.

## Alternatives

- Keep the explaining window (ADR 0081): it offers a control that does nothing.
- Drop the modules a firmware cannot use: the file would change on save, and they would not come back with a driver.

## Consequences

- On the Glove80 there is no Add-ons section and no module pad; a module cannot be switched on or off there until its build drives it. Giving each place its id is then the whole change.

## Kept true by

`src/model/boards/add-ons.test.ts`, `src/workbench/add-ons.test.ts`, `src/ui/properties/AddOnsSection.test.tsx`, `src/ui/keymap/touchpads.click.test.tsx`, `touchpads-driven.click.test.tsx`
