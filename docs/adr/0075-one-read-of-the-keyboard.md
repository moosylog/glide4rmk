# 0075. One read of the keyboard

**Status:** Accepted

**History:** Accepted. First step of one record per stored item (ADR 0076).

## Context

What a keyboard stores was read in two places: `readImage` (`sync/read.ts`) for Send, its read-back and a layer rewrite, and again, part by part, in the connect read (`workbench/open.ts`), which kept each part as a field of its own on the connect bundle and rebuilt an image from them (`imageOfBundle`). A new keyboard item was read twice and named in the bundle, and the two reads could disagree: the connect read normalized the pointing configuration and Send's did not, and the connect read never read the encoders.

## Decision

- **Opening a keyboard reads through `readImage`.** The connect bundle carries `image: KeyboardImage`, what the workbench opens with as both what the keyboard holds and what you want; the bundle's fields for each stored part are gone. The lighting reports the connect read takes anyway (state, output mode, effect, overlay effect) give their parts of the image (`reportedParts`) instead of being read twice, and the scene status its layer policy.
- **Each part's read is named once,** in `READ_PARTS`: the words a failed read is reported in and whether the firmware may lack it.
- **A read is strict unless told otherwise.** `readImage(session, features, { onFailedRead })`: without it, a failed part fails the read, as Send needs; the connect read passes it, so the part takes its empty value and is kept in `incompleteReads` (a failure that says the firmware lacks an optional part is no fault). The keys and the layer state always fail the read; a keymap layer of the wrong length does too.
- **The read learns the slot counts on the way** (`ReadImage.sizes`): tap-hold profiles, hold-trigger positions, auto-mouse layers. The capability set takes them from the bundle, as before.
- **The pointing configuration is read as the draft keeps it** (`normalizePointingConfig`), so an unchanged configuration compares equal in Send's read-back.

## Alternatives

- Keep the connect read and test that it agrees with `readImage`: two reads to keep in step, which is what the records (ADR 0076) removed.
- A tolerant read that collects failures in its result: every caller that wants a strict read would then have to check it; a callback keeps strict the default.

## Consequences

- A new keyboard item is read in one place, and the connect bundle names no stored part.
- Opening a keyboard with encoders reads them at once rather than when first shown.

## Kept true by

`src/workbench/open.test.ts` ("reads what Send reads"; a failed table read kept as a diagnostic), `src/architecture/probing.test.ts`
