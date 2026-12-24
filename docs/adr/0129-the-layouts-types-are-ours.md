# 0129. The layout's types are ours

**Status:** Accepted

**History:** Accepted; amends 0071 and 0088.

## Context

`model/wire.ts` (ADR 0071) passed the types of the package generated from RMK straight through. A renamed type was one alias there, but a type that took another shape, or a renamed field, reached every file that reads it. Tried on a copy: another shape for `TapHold` broke 22 production files, a renamed `led_id` 42. RMK calls Rynk experimental and says its shapes may change in any release.

## Decision

- **The types are written out in `src/model/wire/`,** by subject, and `model/wire.ts` exports them. They are the app's own: they started with the shapes RMK had and do not follow it.
- **Only the session's protocol files import the generated package** (`session/link-*.ts`, `open-link.ts`, `program-ops.ts`, `lighting-rules.ts`, `wasm.ts`, `build-identity.ts`). The session interface (`session/types.ts`) and the simulated boards speak our types.
- **TypeScript compares the two there.** While the shapes are the same nothing is translated and nothing costs anything at run time. When RMK's differ, those files stop compiling, and the translation is written there.
- **The file converter's types stay its own** (`src/config/`, from `src/vendor/moergo-config-wasm`), compared with ours in `config/` in the same way.
- **Ours change when the app needs it:** a new RMK feature adds its type by hand, in the change that uses it.

## Alternatives

- A neutral model of our own design, translated both ways: a rewrite of most of `model/` with nothing to show for it today.
- Aliases in the seam: they cover a new name for a type, not a new shape or field.

## Consequences

- An RMK change that adds something the app does not use changes nothing here; a field added to a type the keyboard only reports goes unseen until it is added to ours.
- A field added to a type the app writes stops the protocol file from compiling, so it cannot be left out by accident.

## Kept true by

`src/architecture/boundaries.test.ts` and `npx tsc -b`.
