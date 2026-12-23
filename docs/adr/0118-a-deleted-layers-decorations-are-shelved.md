# 0118. A deleted layer's decorations are shelved

**Status:** Accepted

## Context

A layer delete drops the layer's key decorations (ADR 0094). While the delete is only drafted, Discard or forgetting the kept draft brought the layer back without them. Undo had them, but the history is gone after a reload.

## Decision

A fifth layout note, `shelvedDecorations`, holds the decorations of each deleted layer under the layer's name on the keyboard (a layer renamed before it went comes back under that name). A layer that is taken back gets them again (`workbench/layer-notes.ts`). Every delete rewrites the entry for its name, and names the keyboard no longer has are dropped at the next layer change.

## Consequences

- The shelf is kept in the browser with the other notes and is part of Undo. No layout file holds it.
- An entry can stay after its delete was sent, until the next layer change. It is used only for a layer of that name that a discard brings back, and a delete of that layer would have rewritten it first.

## Kept true by

`src/workbench/decorations.test.ts`, `src/config/layout-notes.test.ts`
