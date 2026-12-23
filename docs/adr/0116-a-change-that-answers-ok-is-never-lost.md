# 0116. A change that answers ok is never lost

**Status:** Accepted

## Context

A commit was made from what you want, then waited for Guard, then written over what you want. Whatever changed in between (another call, a change made while Guard's question was open) was dropped, though it had answered ok. Paint, Undo, imports and Live's lighting writer had the same gap.

## Decision

- **Made again, not queued.** `commitImage` takes a maker, not an image. If what you want or the notes changed while Guard judged, it makes the change again from what is there now and judges that. `judgedEdit` does the same; every single edit goes through it or through a commit.
- **Refused where making it again could drop something:** a file import and a Flow (they were made from the whole layout), Undo and Redo (the newest step is now another), and a paste, move or delete of layers when the layers changed (the input names them by slot).
- **Live:** a send that fails puts back only the notes the change set; the lighting writer puts back only picks nobody has replaced.
- A later write of the same key, or of a whole value (the rules, pointing, the add-on modules), still wins, as two changes in a row do.

## Alternatives

- One queue for every write: an open question would hold up every other change, and a change made from inside it would wait for itself.
- Applying only the difference to the newer layout: after a layer rewrite the same positions hold other keys.

## Consequences

- Guard can ask twice when the layout changes under its question.
- In Live an edit made while another is being sent is refused (`SENDING`), as before.

## Kept true by

`src/workbench/overlap.test.ts`
