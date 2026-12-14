# 0076. One record per kind of stored item

**Status:** Accepted

**History:** Accepted (#185). Second step of todo 71 (`docs/plans/reviewer-points.md`); ADR 0075 was the first. Amended with the behavior settings (#186): parts read only when asked for, the comparison rule, the slot counts on the capability facts, the guard on the plumbing files. Amended with the lighting controls (#187): a null that is a value, parts the connect read takes from the reports, records without a file place. Amended with the pointing configuration and the wake layers (#188): a part read behind the flag that says the keyboard has it, a record's own comparison, the guard's item contexts. Amended with the macros and the rules (#189): an item named apart from its part, a write phase that depends on the change, a count for Review & send, the keyboard's sizes for a read and a file check. Amended by ADR 0077 (#193): a record names its capability by its id, `read.asked` is only `true`, and the plumbing loops over `ITEM_RECORDS`, where each of these records is a record of one item. Amended by ADR 0077 (#194): the lighting controls have a file place of several keys (`place`), so the file code no longer puts them in the lighting section itself.

## Context

A kind of stored item was named wherever something happens to it: its field of the image, its read, its comparison (`sync/items.ts`), its step and its place in the write order (`sync/plan.ts`), its write (`sync/write.ts`), its layer rewrite twice (`layers/management.ts`, `workbench/draft/layer-change.ts`), its group in Review & send (`workbench/draft/changes.ts`), its file key in the export, the import, the saved-file check and the board conversion (`config/`), its slot count on the connect bundle, and the test helpers. `autoMouseLayers` was in 18 files without tests. RMK and Rynk keep adding items.

## Decision

- **A part of the image stored as one item is defined by a record** (`WholeItem`, `sync/kinds/types.ts`): its part of the image (which is also its item's kind), a description, its read (with the words a failure is reported in, whether the firmware may lack it, its empty value and the slot count it learns), its write, its write phase (create, change, remove), how a layer move rewrites it, its Review & send area, what it needs (a pointing device), and its place in a layout file (section, key, what an entry and the part are called, whether the entries are limited by the slots, whether MoErgo JSON keeps it).
- **The list `WHOLE_ITEMS`** (`sync/kinds/index.ts`) holds the records in write order within their phase. The read, the comparison, the planner, the writer, both layer rewrites, Review & send, the file export, import, saved-file check and board conversion loop over it; `SyncItem` and `SyncStep` take its kinds as types.
- **The read's slot counts go on the bundle as one value,** `sizes` (`ReadSizes`), instead of a capacity field per item.
- **The layer mapping helpers move to `model/layer-mapping.ts`,** so a record can rewrite its layers without importing the layer planner, which goes through the records.
- **A guard** (`src/architecture/item-records.test.ts`) fails when a record-defined item's kind or file key is named outside its record, the image, the session, the generated types and the test helpers.
- **A part some firmware lacks is read only when asked for, by its kind** (`read.asked`; `ImageFeatures` takes the kinds, `EVERY_ASKED` asks for all of them at connect), and is absent from the image when not read.
- **An item is compared, and so written, when you want a value for it (not null) and the keyboard's side was read (not absent)** (`bothHold`).
- **A file entry that does not fit the keyboard** is skipped with the record's own reason (`file.check`), besides too many entries for the slots (`file.sized`) and a part the keyboard lacks.
- **The capability facts read the slot counts from `sizes` too:** the bundle's hold-trigger capacity field is gone.
- **The guard looks at the plumbing files** (read, compare, plan, write, open, layer rewrites, Review & send, the file): an item named there as a string, or a file key of more than one word named at all, fails it. Features that use an item's value name it as they must.
- **Null is a value for some parts** (`nullIsValue`: no overlay effect): such an item is compared and written when you want null, where for the rest null means the part could not be read.
- **A part the keyboard's reports give at connect** (`read.fromReports`: the lighting state, the effect, the effect on top, the layer policy from the scene status) is not read again by the connect read (`ASKED_AT_CONNECT`).
- **A record has a file place only where one file key is the whole part.** The lighting section maps several keys onto the lighting controls together (brightness and background into one part, the effect, its overlay and parameters counted as one change), so the file code still puts them there; the guard checks the file code only for records with a file place.
- **A part read behind the flag that says the keyboard has it** (`read.asked: "pointingSupported"`, `"lightingOutputSupported"`) is read with the image, and takes `empty` when the keyboard has none (no pointing configuration, no wake layers).
- **A record can compare in its own way** (`same`; the pointing configuration without the revision the keyboard counts); the comparison and the planner ask `sameItem`. Its write can read first (the pointing configuration goes on top of the revision the keyboard holds).
- **The guard matches an item where the plumbing names one:** its kind (`kind: "x"`, `case "x"`) or a part passed by name (`set(build, "x", …)`); a string naming something else of the same name (the Review & send area `"pointing"`) is not the item. The guard tests its own rule.
- **An item can be named apart from its part** (`macros` for `macroOps`, `rules` for `runtimeConditionalScenes`), as a kept draft from an earlier build names it: `part` says which, and `partOf` finds it.
- **A write phase can depend on the change** (`phaseOf`: a macro region that only drops macros from its end goes after the keys), **a record can count a change for Review & send** (`count`: the rules, by the LEDs they change), and a part can take a value when unread that differs from its empty value (`read.unread`: the macro region is absent unread, empty when its read failed).
- **A read and a file check get the keyboard's sizes** (`ReadCaps`: macro space and slots); the settings read-back fetches them only when a record asks.
- `autoMouseLayers` was the first record; the behavior settings (`behaviorOptions`, `behavior`, `holdTriggerPositions`), the lighting controls (`layerPolicy`, `lightingState`, `program`, `extension`, `extensionOverlay`), the pointing configuration, the wake layers, the macros and the rules followed. The rest follow by group (todo 71), each moving into `WHOLE_ITEMS` or, for items named by index (a key, a slot, a layer's lights, a profile, an effect's parameter), a record kind of its own.

## Alternatives

- One record type for every item, whole or indexed, now: the indexed items differ in how they are compared and planned (rows, empty slots, cells by layer); their record kind is shaped when their group moves.
- A record's file key typed by the file format: the format's types are the converter's, below which `sync/` sits; the export instead types the keys it does not write out itself (`RecordedBehaviorKey`), so a key the format gains fails to compile until a record or the export says what goes in it.

## Consequences

- A new item stored whole is a field of `KeyboardImage`, a record and its session call.
- Within the change phase, the records are written in their list's order, after the layer lights (the rules go after the lights they sit over, as before); the layer lights now go before the behavior options, the auto-mouse layers, the pointing configuration and the wake layers, which reference none of them. The effect program still goes before the effect that runs it.
- Its JSON Schema for WebMCP joins the record with todo 75.

## Kept true by

`src/architecture/item-records.test.ts`, `src/sync/plan.test.ts`, `src/sync/items.test.ts`, `src/layers/management.test.ts`, `src/config/document.test.ts`, `src/config/migration.test.ts`
