// Importing a layout file: the file over what you want, made one commit like
// an operation's result (ADR 0019): judged by Guard once, one Undo step; in
// Draft it waits for Send, in Live it is sent at once through Send's path.

import type { ImportedLayout, LayoutImport } from "../config/transfer";
import type { LayoutNotes } from "../config/layout-notes";
import { errorMessage } from "../session/errors";
import { isUnsupportedError } from "../session/unsupported";
import { commitImage } from "./apply";
import type { IoContext, IoWriteResult } from "./io";
import { labelsFor } from "./labels";
import { pointingReloaded } from "./pointing-reload";
import { movedSince } from "./guard-io";
import { refused } from "./io-result";

export interface LayoutImported {
  layout: ImportedLayout;
  written: IoWriteResult;
}

/** Reads what the file needs and the keyboard was not read for, then commits the file. */
/** Imports a layout, with what its file keeps beside the keys: behavior labels
 *  (ADR 0020) and add-on modules (ADR 0028), when it says. */
export async function importLayout(
  context: IoContext,
  file: LayoutImport,
  notes: Partial<LayoutNotes> = {},
): Promise<LayoutImported> {
  const { session, getState, dispatch } = context;
  let pointingUnread: string | undefined;
  // A missing configuration can mean the connect-time read failed, not that
  // the keyboard has none: ask once more.
  if (file.reads.pointing && getState().base.pointing === null) {
    try {
      for (const action of pointingReloaded(getState(), await session.pointing.get())) dispatch(action);
    } catch (error) {
      pointingUnread = isUnsupportedError(error) ? "unsupported by this keyboard" : errorMessage(error);
    }
  }
  if (getState().reports.lighting.extension !== null) {
    const unread = file.reads.paramEffects.filter((effect) => getState().reports.lighting.params[effect] === undefined);
    for (const effect of unread) {
      const items = await session.lighting.extensionParams(effect).catch(() => []);
      dispatch({ type: "reported", part: { kind: "params", effect, items } });
    }
  }
  const state = getState();
  const layout = file.onto(state, state.want, pointingUnread);
  // A file replaces the layout whole, so it is never made again over a newer change (ADR 0116).
  const written = await commitImage(context, (now) =>
    movedSince(state, now)
      ? refused("busy", "Your layout changed while the file was being imported, so nothing was changed. Import it again.")
      : { ok: true, image: layout.image, notes: notes.labels ? { ...notes, labels: labelsFor(notes.labels, layout.image) } : notes },
  );
  return { layout, written };
}
