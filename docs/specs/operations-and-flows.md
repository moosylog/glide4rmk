# Operations and Flows

Every bulk change is a named, pure function from one image of the keyboard to the next; a Flow is a script that returns calls to them. Decisions: ADR 0019, 0020, 0025, 0027, 0031, 0078.

## What it promises

- **An operation** is `run(image, input, facts) → { ok, image } | { ok: false, message }` (`src/operations/types.ts`). It reads nothing and writes nothing: no session, no file, no screen (`src/architecture/boundaries.ts`). `facts` is what the keyboard is but does not store (columns, capacities, compiled lighting, active layers).
- **What an operation takes is JSON Schema** (ADR 0078): its `input` is built from typed parts (`src/model/schema.ts`), the actions from `src/model/action-catalog.ts` and what a stored item holds from `src/model/item-schemas.ts`, which the item records name too; the compiler checks each against the type it describes. `runOperation` checks the input through its nesting before it runs; a refusal names the field and why (`input: { field, problem }`), and `io.apply` passes it on as `invalid`.
- **The catalog** (`src/operations/catalog.ts`, `operationCatalog()`) lists every operation with its description and its input as JSON Schema, the shapes it names in `$defs`. The workbench's `catalog()` (`src/workbench/calls.ts`) lists them beside the io's own calls (`set_key`, `undo`, `redo`, `send`, `set_live`, `discard`, `import_layout`, `run_flow`), and `callByName` checks a call's JSON input and makes it through the io, the path a click takes. Names follow GLIDE's where GLIDE has the operation (`set_keys`, `add_behavior`, `update_behavior`, `add_layer`, `rename_layer`); the former names `create_behavior` and `set_behavior` still run. Today: keys (`set_keys`, `swap_keys`, `set_key_timing`, `set_key_decorations`), combos (`set_combos`, `rename_combo`), layers (`add_layer`, `rename_layer`, `move_layer`, `delete_layer`), lighting (`set_key_light`, `set_key_effects`, `set_layer_lights`, `copy_layer_lights`, `clear_layer_lights`, `clear_scene_cells`, `set_connection_key`, `set_battery_bar`, `set_magic_layer`, `run_effect_program`, `remove_effect_program`), `apply_transform`, behaviors (`add_behavior`, `update_behavior`, `set_timing_profile`, `set_hold_triggers`, `rename_behavior`, `delete_behavior`, `delete_unused_behaviors`) and the clipboard (`paste_behaviors`, `paste_keys`, `paste_key_style`, `paste_layers`, `paste_combos`). A key clip copied on a board that stores lights carries each key's light; `paste_key_style` lands the keys as `paste_keys` does but gives each only that light (or none), leaving the bindings. Between boards with a transfer map (Glove80 ↔ Go60, `src/model/boards/transfer.ts`), `paste_keys` and `paste_key_style` keep the group's row-and-column shape, map thumbs and profile hold-trigger positions through the board map, and refuse the whole paste when any key would land off the keyboard or has no counterpart thumb.
- **The queries** (`src/workbench/queries.ts`) are what a caller without the screens reads: one list, each with a name, a description and its input and output as JSON Schema, from the same parts as the inputs (`src/workbench/query.ts`). The layout's (`queries-layout.ts`): `layers`, `keys`, `profiles`, `combos`, `macros`, `lights`, `rules` and `find`, which finds layers and your behaviors as Pick Key's search does (`src/model/find.ts`). The workbench's (`queries-reports.ts`): `draft` (Review & send's groups, the areas Discard takes), `usage`, `key` (a key's details), `battery` and `connection` as last reported, and three that ask the keyboard as the This keyboard tab does through them: `split_half`, `follow_cable` and `split_latency`, refused as `unsupported` on a layout file. A query never writes, dispatches, or touches the draft or the history. `queries()` lists them; `runQuery` checks JSON input and answers `{ ok, value }` or a refusal; `ask` is the typed read for TypeScript.
- **A layer move, delete or add rewrites every reference to a layer** (`src/layers/management.ts`; the layer names, the default layer, the layer lights and the parts stored whole as their records move them, `relayered` in `src/sync/kinds/records.ts`), so before one runs `io` reads the keyboard whole and refuses when a part that can name a layer is unknown: the layer names, the behavior options, the pointing configuration on a keyboard with a pointing device, the wake layers on one with lighting output (`src/workbench/io-layers.ts`). A keyboard without a pointing device or lighting has nothing there to rewrite, so its layers move like any other's.
- **Applying one is always the same** (`io.apply`, `applyOperation` in `src/workbench/apply.ts`): run it on what you want, Guard judges the result whole, it becomes one commit and one Undo step, and the mode decides when it is written; in Live it is all or nothing.
- **A Flow** is a `.flows` file (GLIDE's TOML with a jq script; [flows/README.md](../../flows/README.md)). The script reads `$view`, `flowView` (`src/workbench/queries-layout.ts`): `describe(image, board)` (`src/operations/describe.ts`), the layers as rows of the keyboard's own actions and the board's key groups (its profile's, or on a board the registry does not know those the person marked and the layout keeps, ADR 0057), and beside it the `combos`, `macros`, `lights` and `rules` as their queries give them, and the `forks` and `tap_patterns` that are set (slot, name, value), with a jq library in front (`src/operations/flows/library.ts`). It returns operation calls; `fold` runs them one after the other on the same image, and the first that fails stops the run, so a Flow changes all it asked for or nothing (`src/operations/flows/fold.ts`). The result is committed like an operation (`src/workbench/flows.ts`).
- **jq runs sandboxed** in a worker with a time limit in the browser, in Node in tests (`src/operations/flows/jq.ts`). A file that is not a GLIDE4RMK Flow, or breaks a rule, is refused with a sentence naming it (`file.ts`). A run's log holds names, counts and reasons, never keys (`log.ts`).

## GLIDE's Flows as they are

The result of the spike that ran GLIDE's Flows unchanged. `src/test/glide-flows.test.ts` runs GLIDE's 24 shared Flows unchanged (copies in `src/test/fixtures/glide-flows/`), with their default choices, on MoErgo's Go60 factory layout and a Glove80 layout, then sends each result through the MoErgo JSON round trip; where a Flow leaves a new behavior to put on a key, the test puts it there. None is a GLIDE4RMK Flow as written (no `runs_on`, and it rewrites a MoErgo file instead of returning operations), so a survivor is still a port. No jq run fails.

| GLIDE Flow | Verdict | Why |
| --- | --- | --- |
| `macos-windows-swap` | already a GLIDE4RMK Flow | `macos_windows_swap`: the `apply_transform` operation, and the Redo option on keys |
| `macro-wizard` | survives | the text is kept once the macro is on a key; on no key, as the Flow leaves it, it is dropped |
| `number-row-symbols` | already a GLIDE4RMK Flow | `number_row_symbols`; the mod-morphs are forks on the base layer, the tap dances tap patterns, the hold-tap a tap-hold on one profile |
| `programmer-punctuation` | already a GLIDE4RMK Flow | `programmer_punctuation`; the mod-morphs are forks on the base layer, the F4 tap dance a tap pattern |
| `symbol-layer` | already a GLIDE4RMK Flow | `symbol_layer_glove80` and `symbol_layer_go60`, one per board: GLIDE's key lists, each with its places; its colours and labels are the layout's decorations |
| `mouse-emulation` | already a GLIDE4RMK Flow | `mouse_keys_glove80` and `mouse_keys_go60`: the Mouse layer with GLIDE's move, scroll and click keys; the MouseSlow, MouseFast and MouseWarp layers are left out, since their pointer speeds are compile-time firmware config |
| `swap-trackpads` | survives with losses | nothing of it is kept: trackpad settings are not read (Go60; the Glove80 layout has none) |
| `app-switcher-key` | does not parse here | its macro has no Rynk equivalent |
| `app-switcher-layer` | does not parse here | the navigation layer reads, the switcher macros it is for do not |
| `emoji-layer-full` | does not parse here | its emoji macros have no Rynk equivalent |
| `hrm_autoshift` | does not parse here | Go60: a one-shot macro is refused; Glove80 reads it, but the one-shot keys turn into plain Autoshift keys |
| `oneshot-shift-dance` | does not parse here | a hold-tap inside its tap dance has no Rynk equivalent |
| `shift-dance` | does not parse here | its hold-tap has no Rynk equivalent |
| `smart-keys-top-15` | does not parse here | hold-taps, and mod-morphs inside tap dances, have no Rynk equivalent |
| `world-layer` | does not parse here | accent macros inside its behaviors have no Rynk equivalent |
| `alternative-layouts` | already a GLIDE4RMK Flow | `alternative-layouts` |
| `autoshift` | already a GLIDE4RMK Flow | `autoshift`; GLIDE's own parses, but every key of its layer types A (see Known limits) |
| `home-row-mods` | already a GLIDE4RMK Flow | `hrm-create` |
| `home-row-mods-remove` | already a GLIDE4RMK Flow | `hrm-remove` |
| `hrm-timing` | already a GLIDE4RMK Flow | `hrm-timing` |
| `mirror-halves` | already a GLIDE4RMK Flow | `mirror-halves` |
| `auto-decorate` | already a GLIDE4RMK Flow | `auto-decorate`; colours and labels are the layout's decorations (ADR 0094), set through `set_key_decorations` |
| `magic-key-style` | already a GLIDE4RMK Flow | `magic-key-style`; the picture's own colour is not kept |
| `underglow-from-key-colors` | not applicable | PR36 lighting in Custom Devicetree; GLIDE4RMK has its own lighting |

## Files

`src/operations/` (one file per family, `decorations.ts` the key decorations; `catalog.ts`, `describe.ts`, `guard-input.ts`), `src/model/schema.ts`, `src/model/item-schemas.ts`, `src/operations/flows/`, `src/workbench/apply.ts`, `src/workbench/calls.ts`, `src/workbench/query.ts`, `src/workbench/queries.ts`, `src/workbench/queries-layout.ts`, `src/workbench/queries-reports.ts`, `src/model/find.ts`, `src/workbench/flows.ts`, `flows/shared/`, `flows/glove80/`, `flows/go60/`.

## Tests

`src/operations/operations.test.ts`, `flow-operations.test.ts`, `decorations.test.ts`, `src/model/schema.test.ts`, `src/model/item-schemas.test.ts`, `src/model/find.test.ts`, `src/test/headless.test.ts`, `src/test/tool-caller.test.ts`, `src/test/glide-flows.test.ts`, `describe.test.ts`, `behaviors.test.ts`, `lighting.test.ts`, `magic-layer.test.ts`, the `paste-*.test.ts`; `src/operations/flows/flows.test.ts`, `library.test.ts`, `browse.test.ts`; `src/workbench/apply.test.ts`, `io-layers.test.ts`, `flows.test.ts` and one `flows-*.test.ts` per shipped Flow (`flows-decorate.test.ts` for both that decorate).

## WebMCP

`offeredTools(current)` (`workbench/offer.ts`, ADR 0090) lists `catalog()` and `queries()` as tools for an assistant; `run_flow` only with `flows`, which the page does not pass. A call goes through `callByName` and so through the io, a query through `runQuery`; with no workbench open a tool answers `NO_WORKBENCH`. `ui/webmcp.ts` registers them at app start (`main.tsx`) on `document.modelContext`, else `navigator.modelContext`, top-level page only, while the Assistant setting (`PREFERENCES.assistant`, off by default) is on; turning it on lists the tools without a reload, turning it off takes them back; the workbench on screen is the one they act on (`offerWorkbench`). Each answers `{ content: [{ type: "text", text }] }`, the text being the answer as JSON.

## Known limits

- A file import is a commit, not an operation, by decision (ADR 0023); a caller imports with the `import_layout` call (ADR 0079).
- GLIDE's own Flows are rewritten by hand: the ones the table marks as already a GLIDE4RMK Flow are done; the rest of the table does not read here as it is (the shift dance, app switcher and emoji ones need behaviors Rynk has no equivalent for) and is ported when people ask.
- The MoErgo JSON converter does not read the parameters ZMK passes into a macro: GLIDE's Autoshift macro is read with its placeholder, so each of its keys types A, with no note. A file that carries the same macro is read the same way.
