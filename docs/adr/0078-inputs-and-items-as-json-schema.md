# 0078. Inputs and stored items as JSON Schema

**Status:** Accepted

**History:** Accepted (#PR75), todo 75 (`docs/plans/reviewer-points.md`, point 15).

## Context

A caller that is not TypeScript (a Flow, later an assistant through WebMCP, todo 48) has to know what an operation takes and be told which part of its input is wrong. Eighteen operation inputs were of kind `value`, which says nothing of their shape, `checkInput` looked only at the top level, and some operations checked their own input again in their own words (`set_keys`, `set_combos`, `set_timing_profile`, `set_connection_key`). The shapes a pasted clip is checked against were a second description of the same things (`model/key-action-shape.ts`, ADR 0044). The io's own calls (a key, Undo, Send, Draft or Live, Discard, a Flow) had no description at all.

## Decision

- **One source per shape, as JSON Schema (draft 2020-12).** Schemas are built from small typed parts (`src/model/schema.ts`: `integer`, `text`, `object`, `tagged` for Rust's enums, `anyOf`, `named` for a shape used in many places, given as a `$ref`), so the compiler knows the type each accepts. `exactly<T>()` makes it check that a schema accepts exactly an existing type, no more and no less: an action, field or variant RMK adds fails the typecheck where its schema is.
- **Actions** (`KEY_ACTION`, `ACTION`, the HID, consumer, system and steno keys, the modifiers) are in `src/model/action-catalog.ts`, beside the actions the pickers offer. **What a stored item holds** (an encoder's actions, a combo, a tap pattern, a fork, a macro, a timing profile, a light, a rule) is in `src/model/item-schemas.ts`, which replaces `model/key-action-shape.ts`: the paste checks of ADR 0044 are now `fits` against these schemas.
- **Every item record says what it holds** (`schema` on `ItemRecord` and on `WholeBody`, `src/sync/kinds/`): the shared shapes come from `model/`, a shape only one record has is written in its record. The shapes live in `model/` rather than in the records because operations are pure and may not import the records (`operations-are-pure`), and pasted clips are checked in `model/`. A test checks that what the plain 36, the Glove80, the plain fixture, TailorKey and the Go60 with trackpads hold fits each record's schema.
- **An operation's input is one schema** (`Operation.input`, replacing `inputs: InputField[]`), an object whose fields are described for a reader who has not seen the screens. Where an input type is the operation's own, it is derived from the schema (`Infer`); where it exists elsewhere (`KeyLight`, the status presets) the schema is checked against it with `exactly`. `runOperation` checks the input through its nesting before it runs; a refusal names the field and why, as data (`input: { field, problem }`, the field as `input.keys[0].action.Single.Key.Hid`), and the io passes it on with the reason `invalid`. The operations no longer check their input's shape themselves.
- **One catalog of calls.** `operationCatalog()` gives each operation's name, description and input with the shapes it names in `$defs` (`present`). The workbench's `catalog()` (`src/workbench/calls.ts`) lists those beside the io's own calls, `set_key`, `undo`, `redo`, `send`, `set_live`, `discard` and `run_flow`, each with a description and an input schema; `callByName` checks a call's JSON input the same way and makes it through the io, the path a click takes.

## Alternatives

- Generating the schemas from the TypeScript types at build time: a build step and a generated file that follows the WASM clients, which are not committed; descriptions would come from the wire types' comments, not for a reader of this app.
- A schema library (Zod, TypeBox): a dependency for what a few parts do; their JSON Schema output and error paths would still need shaping for a caller.
- Keeping the shapes in the records only: the operations and the clip checks could not reach them.

## Consequences

- An input that does not fit is refused before the operation runs, with the field and the reason; messages a Flow gets change wording (`input.timing.mode must be one of …`).
- A test (`ajv`, a development dependency) checks that every catalog entry is valid JSON Schema and that `problemWith` accepts and refuses as a JSON Schema validator does.

## Kept true by

`src/model/schema.test.ts`, `src/model/item-schemas.test.ts`, `src/sync/kinds/records.test.ts`, `src/test/headless.test.ts`, `src/operations/operations.test.ts`
