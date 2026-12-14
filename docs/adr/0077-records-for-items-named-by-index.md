# 0077. Records for items named by index

**Status:** Accepted

**History:** Accepted (#193). Step 71a of todo 71 (`docs/plans/reviewer-points.md`, point 11); ADR 0076 shaped the records of parts stored whole. Amended with the per-index tables (#194, 71b): `morseProfile` and `effectParam` as records, written after the whole parts; a file place of several keys, with the keyboard's reports, an import order and a change reported once (the effect), which the lighting controls take too.

## Context

ADR 0076 gave each part stored whole one record and left the items named by index (a layer's name, the default layer, a layer's lights, a morse profile, an effect's parameter, a key, an encoder, a slot) as cases in the item list, the planner, the writer, Review & send, the layer rewrites and the file code, to be shaped "when their group moves". It also named a record's capability by a read flag (`read.asked: "pointingSupported"`), not by the capability the keyboard reports.

These items differ from the whole parts in ways the whole record cannot say: there are many of one kind (one per layer, per slot, per key); the items compared are listed from both images (a layer's lights exist where either holds cells); a change is written in steps that are not the item (a layer's lights go as the scene table, keys as whole rows); and a layer move relocates them rather than rewriting what they name.

## Decision

- **An item named by index is defined by a record** (`ItemRecord`, `sync/kinds/indexed.ts`): how an item is named (`key`) and listed (`list`), its value in an image and an image with it set (`valueAt`, `withValue`), how two values compare (`same`), what a send writes for a change (`plan`: steps, each with its write phase) and the kinds of step it writes (`steps`), how a step is written (`write`, with the cells it reports one by one, `cells`), what a step carries for a failed write's message (`words`), its value with the layers it names moved (`remapValue`), its part of an image after a layer move (`relayer`), its Review & send group and count (`review`, `count`) and its place in a layout file (`file`: a section, a key, a name, what an export writes and what an import does with the file's value).
- **A part stored whole is the same shape with one item.** `ITEM_RECORDS` (`sync/kinds/records.ts`) lists the indexed records, then each `WHOLE_ITEMS` record as a record of one item named by its kind, in write order within their phase. `differences`, `valueAt`, `withValues`, `itemKey`, `planSync`, `writePlan`, the draft's layer rewrite (`mappedValue`), the layer planner (`relayered`), Review & send's groups and counts and Send's failure message go through it: the record of an item's kind (`itemRecordOf`), or of a step's kind (`stepRecordOf`). The read and the file code for the whole parts keep using `WHOLE_ITEMS`, whose records hold more (the read, the file check).
- **The order of `ITEM_RECORDS` is the write order:** the layer names (created before the keys that use a slot, let go after), the default layer, the layer lights, then the whole parts. `differences` lists them in the same order, so the default layer now comes before the layer lights there, as it always did in a send.
- **A record names its capability by its id** (`capability: CapabilityId`, `capabilities/types.ts`). `read.asked` is only `true` (read when asked for by kind); a part read only where the keyboard has it (pointing, wake layers, the rules, the macros) says so through its capability, and the read maps the four capabilities it can tell from what it is given to their read flags (`CAPABILITY_FLAGS`, `sync/read.ts`).
- **An indexed record's file place is a function pair,** not a key with checks (`FilePlace`): a layer name, the default layer and a layer's lights each go in a file in their own way (names only where the keyboard keeps them, each listed slot over the kept one; the lights compared in any order). A place names the keys of its section it owns (`keys`), what an export writes in them given what the keyboard reports (`out`) and what an import does with the section (`into`, with the reports and the keyboard's sizes); `at` is its order in the section's import, so the import's summary keeps its order; a change several records report under one word (`joins`: the effect, its overlay and its settings are "effect") is said once.
- **A part stored whole can have a file place too** (`WholeBody.place`): the lighting controls map several keys of the lighting section onto their parts (brightness and background onto the lighting state, the output mode with the wake layers, the scene policy, the rules, the effect and the effect on top). The lighting section is then the records' whole: the export builds it from them (`config/document.ts`), the import puts it through them (`config/import-layout.ts`), and the guard checks the file code for every key of a place.
- **The guard** (`src/architecture/item-records.test.ts`) checks the indexed kinds too: their kind, their step kinds and their file key are named only in their record, in the same plumbing and file code; the read still names the parts it reads (the scene table), so only the kind is looked for there.
- The items tied to a layer (`layerMetadata`, `defaultLayer`, `lighting`) are the first indexed records, written before the whole parts; the per-index tables (`morseProfile`, `effectParam`, #194) are written after them, in the order a send always wrote them; the keys, encoders and slots follow (71c).

## Alternatives

- A second plumbing loop for indexed records beside the one over `WHOLE_ITEMS`: every plumbing file would loop twice, and the planner would interleave the two lists by hand to keep the write order.
- Moving the whole parts' read and file check into the one shape now: their read (asked, from the reports, the slot count it learns) and their file check have no indexed counterpart yet; the indexed items' reads stay in `readImage` until one needs a record.
- Keeping the capability as a read flag: the flags are the read's, and a caller listing what a keyboard stores (todo 75, 76) asks by capability id.

## Consequences

- A new item named by index is a field of `KeyboardImage`, a record in `ITEM_RECORDS` and its session call, plus its read in `readImage`. A new key of a file's lighting or behaviors section is a key of a record's place.
- `differences` lists the default layer before the layer lights. Nothing reads that order but the history's patch lists; the write order is unchanged.

## Kept true by

`src/architecture/item-records.test.ts`, `src/sync/kinds/records.test.ts`, `src/sync/plan.test.ts`, `src/sync/items.test.ts`, `src/layers/management.test.ts`, `src/config/document.test.ts`
