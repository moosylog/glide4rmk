# 0128. Guard's rules beyond layers and references

**Status:** Accepted

## Context

Guard (ADR 0011) stopped a change that points at a missing layer or slot, and asked before one that cuts a layer off. Compared with GLIDE Guard and checked against the RMK source the keyboards run, changes could still go through that leave a layout that misbehaves.

## Decision

Each rule is one entry in `GUARD_RULES`, reports only what the change newly breaks, and rests on the code or RMK's source.

- **A macro that never ends** (stop). RMK queues a macro that a step runs and plays it next (`keyboard/macros.rs`), so a macro that reaches itself types for ever. The two halves around `PauseForRelease` are followed apart (`domain/macro-loops.ts`). Only macros can loop: RMK fires each fork once per press, and a tap pattern's actions are not tap patterns.
- **More than the keyboard holds** (stop): a combo with more keys, or a tap pattern with more patterns, than the keyboard reports, and a tap pattern naming the same taps twice. The operations, Flows and imports could make both; RMK then refuses the write or keeps one. Text lengths, table sizes and number ranges are checked where the value is made (the wire parser, the item schemas, the operations); a profile's name is counted in UTF-8 bytes there too.
- **Removing something still in use** (ask): a macro, tap pattern or tap-hold profile emptied while a key, encoder or combo still uses it, by a screen, a Flow or an import. A screen that has asked about that very behavior says so (`removing`), and Guard does not ask twice.
- **Two of one name** (stop): layers, profiles, and the names of macros, tap patterns, forks and combos, each kind apart. The operations refuse most; a file, or names given together in one change, could still make them. A change that only names something is judged too.
- **The Guard window lists what is already there** (`macro-loop`, an error), as a layout that was opened stays editable.

- **Live writes a value once** (`workbench/realtime.ts`). RMK reports lights "on" while a layer wakes them, whatever it was told (`lighting/standard/engine.rs`), and stores every such write in flash. A value the keyboard reads back otherwise than written is taken as the keyboard holds it, in the same Undo step, never written again.

## Consequences

- The Guard window fixes only what keeps every key doing what it did, and errors can't be hidden (`docs/specs/ui/check-layout.md`).
- A stop has no "Apply anyway".
