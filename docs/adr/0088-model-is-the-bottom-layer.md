# 0088. `model/` is the bottom layer

**Status:** Accepted

**History:** Accepted; refines 0071 and 0087. Todo 83 (`docs/plans/reviewer-points.md`, point 3 of the architecture evaluation).

## Context

Files in `model/` imported the layer metadata, the lighting topology and the runtime lighting rule from `session/types.ts`, image and patch types from `sync/`, a capability type from `capabilities/`, and the file and rule-codec code of the board transfer from `config/` and `session/`. So a change to the session interface's types reached pure code, and no rule said what `model/` may import. `model/workbench-state.ts` called itself an interim home: it held the state of the open workbench, which needs `KeyboardImage` from `sync/`.

## Decision

- **A boundary rule, `model-is-the-bottom-layer`,** says `model/` imports `model/` and the wire seam (`model/wire.ts`), nothing else, with an empty baseline.
- **The domain types live in `model/`:** `LayerMetadata` (`layer-metadata.ts`, with `layersInUse`), `LightingTopology` (`lighting-topology.ts`) and `RuntimeLightingRule` (`lighting/runtime-rule.ts`). `session/types.ts` imports and re-exports them, as it takes wire types through `model/wire.ts`.
- **What a screen shows is plain data in `model/view-types.ts`** (`Mode`, `Selection`, `View`, `LightingTarget`); the pure selection and preview rules name it.
- **The workbench's own types live in `workbench/`:** the state and its actions (`state.ts`), the history's shape (`history-types.ts`), the selectors over what you want (`wanted.ts`) and `withView` (`view-state.ts`). `model/history.ts` keeps the layout notes and the Undo shortcuts.
- **The connect bundle is the session's:** `ConnectedBundle` is what an open produces, and the offline workspace builds one, so it lives in `session/bundle.ts`.
- **The board transfer is split by what it needs:** the key mapping stays in `model/boards/transfer.ts` (operations use it); moving a whole file's snapshot between boards, which reads files and rule codecs, is `config/snapshot-transfer.ts`.
- **Files take what they need, not the workbench:** `config/document.ts` and `config/transfer.ts` take a `DocumentState` (`base`, `want`, `reports`, `notes`), which a `WorkbenchState` satisfies.

## Alternatives

- Keep `KeyboardImage` and the patch types in `model/`: they belong to the write path, which reads and diffs them; moving them would put the write path's types below the code that defines them.
- Leave the three domain types in `session/types.ts` and add a baseline: a baseline for the rule that says what the bottom layer is would excuse the next import.

## Consequences

- A change to the session interface cannot reach `model/`; the compiler finds what a moved type breaks.
- The selectors in `workbench/wanted.ts` are read by screens and by the workbench, not by `config/` or `operations/`.

## Kept true by

`src/architecture/boundaries.test.ts`
