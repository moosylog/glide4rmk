# 0073. What the io answers: why it refused, where a change went

**Status:** Accepted

**History:** Accepted. Todo 80 (`docs/plans/reviewer-points.md`).

## Context

Guard's refusals said why (`reason`, `findings`; #173), but every other refusal was a sentence: Send was writing, the keyboard has no such thing, the keyboard changed it, the link closed, nothing to undo. An accepted change answered `{ ok: true }`, so a caller could not tell whether it waited in the draft for Send, went to the keyboard or into a file; the screen worked it out again from the mode and a preference (`ui/lighting/whereItGoes.ts`). WebMCP and Flows need both as data.

## Decision

- **`workbench/io-result.ts`** defines the answers. A refusal is a `Refusal`: `reason` (Guard's `stopped`, `rejected`, `unanswered`, and `busy`, `unsupported`, `conflict`, `linkClosed`, `nothing`, `invalid`, `failed`) beside its `message`, and Guard's `findings`. An accepted change is `{ ok: true; went: "file" | "draft" | "keyboard" }` (`IoWriteResult`); both fields are required, so the compiler finds a new path that forgets them.
- **Where a change went** is decided once (`destinationOf`): a file's to the file; a keyboard's to the draft in Draft and to the keyboard in Live; the lighting controls with RGB Apply on, try-out lights and device settings to the keyboard.
- **Calls that change nothing kept** (Draft or Live, a pointing read, Guard's judge) answer `IoResult`, without `went`.
- **The lighting controls** (`setLightingState`, `setExtensionState`, `setScenePolicy`) answer too, instead of nothing.
- **The screens' messages read the answer** (`whereItWent`); the Apply button's label still says beforehand where a change will go (`useWhereItGoes`).

## Alternatives

- `went` optional: a forgotten path would answer nothing and a caller would guess again.

## Consequences

- A caller knows whether to Send, and can tell "try again later" (`busy`) from "cannot" (`unsupported`) from "ask the person" (`rejected`, `conflict`).

## Kept true by

`src/workbench/io-result.test.ts`
