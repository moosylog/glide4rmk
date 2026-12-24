# 0132. A key the keyboard would take for another is left out

**Status:** Accepted

**History:** Accepted. Builds on ADR 0036 (Guard reads files back), 0129 (our own types) and 0130 (standard RMK).

## Context

Standard RMK and the fork give the seventh kind of `KeyAction` the same number: `Sticky(Action, profile)` in one, `LayerModTap(layer, modifier, key)` in the other (`rmk-types/src/action/key_action.rs`, standard RMK `fa140731`, the fork `5d818bf6`). The client speaks the fork's, so a sticky key reads as a `LayerModTap`, as a different number of keys, or not at all. The fork also has a few actions standard RMK refuses. The picker hid those (ADR 0130), but an import, a paste, a Flow, a call or a kept draft could still ask for one, and the whole Send then failed.

## Decision

- **The link translates.** On standard RMK a key read as a `LayerModTap` becomes `Unknown`, our own kind, with what the client read (`session/link-keys.ts`). No reference, layer or label is taken from it, and it is written back as the bytes it came as, since a row is written whole. Keys have different lengths, so a page that holds one is read again key by key. A sticky key that would not go back the same, or cannot be read, fails the read with an `UnreadableKeyError`.
- **One rule for what is written,** `sync/foreign-keys.ts`, where every change of what you want passes (`commitImage`, `judgedEdit`, `layoutOnto`): what holds a key the keyboard does not know stays as it was, the rest goes on, and the answer's `notes` (an import's `skipped`) name it. Alone, such a change is refused. It works both ways: an `Unknown` key does not land on a keyboard with the fork's keys, nor in a file.
- **A file does not hold it.** It is saved as no key, and Guard's check of the file names it before the file is saved.

## Alternatives

- A rule of Guard's that stops the change: a whole layout would be refused for one key.
- Keep `LayerModTap` in the image and have each screen ask the capability: every label, reference and file writer would need it.
- Read standard RMK with its own client: ADR 0130 left it for later, and the sticky key is one more reason.

## Consequences

- A keyboard with sticky keys of the default profile does not open yet; it says why.
- A tap pattern, fork or macro is left as it was whole, also when only one of its actions is not known.

## Kept true by

`src/session/standard-link.test.ts`, `src/workbench/foreign-keys.test.ts`, `src/ui/shared/connect-error.test.ts`
