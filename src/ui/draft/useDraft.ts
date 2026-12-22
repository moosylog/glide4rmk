// The draft, as the status chip and the review window use it. In Draft mode
// changes stay in GLIDE4RMK until Send writes them all to the keyboard in one
// go; in Live mode each change goes at once. RMK stores every write, so the
// draft is held here, not on the keyboard (docs/adr/0010-draft-and-live.md).

import { useMemo, useRef } from "react";
import { askConfirm, showToast } from "../messages/store";
import { useBusy, useWorkbench } from "../state";
import { draftGroups, draftSize, type DraftGroup } from "../../workbench/draft/changes";
import { liveSendDue, sendWaits } from "../../workbench/draft/selectors";
import { UNATTENDED } from "../../workbench/draft/send";
import { useTerms } from "../terms";
import { inDraft } from "../../model/link-state";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function useDraft() {
  const { bundle, state, io } = useWorkbench();
  const busy = useBusy();
  const latest = useRef(state);
  latest.current = state;
  const groups = useMemo(() => draftGroups(state), [state]);
  const size = draftSize(groups);
  const sending = busy.batchBusy || busy.lightingBusy;
  const term = useTerms();
  const cells = busy.sendProgress?.cells;

  return {
    /** A file has no keyboard to send to: everything is the file's. */
    offline: bundle.session.kind === "offline",
    live: !inDraft(state),
    groups,
    size,
    sending,
    /** What a send under way is doing, for its spinner: the layer lights cell by cell, then while the keyboard stores them. */
    sendingText: !cells
      ? `Sending ${plural(size, "change")}…`
      : cells.left > 0
        ? term("send.cellsLeft", cells)
        : term("send.storing", cells),

    /** Sends everything; true when the keyboard has it all. */
    async send(): Promise<boolean> {
      if (sending || size === 0) return size === 0;
      const total = size;
      const sent = await io.applyBatch();
      if (!sent.ok && sent.guarded) return false; // Guard has said why
      // What waits now, from the io: this render's state is from before the send.
      const left = sent.waiting ?? 0;
      if (sent.ok && left === 0) {
        showToast(`${plural(total, "change")} sent: the keyboard has them all`, { tone: "ok" });
        return true;
      }
      // The keyboard stopped answering: its message says what happened and what is kept.
      if (!sent.ok && sent.linkClosed) {
        showToast(sent.message, { tone: "danger" });
        return false;
      }
      const why = sent.ok ? "" : ` (${sent.message})`;
      showToast(`${plural(left, "change")} could not be sent and stay in the draft${why}: try Send again`, { tone: "danger" });
      return false;
    },

    /** Live: changes a send left behind, which wait for Review & send. */
    waiting: size > 0 && sendWaits(state),

    /** Live: what is waiting (lighting, lock and battery lights) goes through the
     *  same path as Send, when it is due and without asking anything. */
    async flush(): Promise<void> {
      if (liveSendDue(latest.current)) await io.applyBatch(UNATTENDED);
    },

    /** Drops the whole draft after a yes; true when it is gone. */
    async discard(): Promise<boolean> {
      const yes = await askConfirm({
        title: `Discard ${plural(size, "change")}?`,
        body: "They are not on the keyboard, and they will be gone. The keyboard keeps what it has.",
        confirmLabel: "Discard",
        danger: true,
      });
      return yes && (await discardAll());
    },

    /** Drops one group of the review window. */
    async discardGroup(group: DraftGroup) {
      const done = await io.discard(group);
      if (!done.ok && !done.guarded) showToast(`Nothing was discarded: ${done.message}`, { tone: "danger" });
    },

    async setLive(live: boolean) {
      if (!live) return void io.setLive(false);
      if (size > 0) return;
      const yes = await askConfirm({
        title: "Warning: Live updates use your keyboard's limited flash write cycles",
        body:
          "Your keyboard stores its layout in flash memory, which has a limited number of write cycles.\n\n" +
          "When Live mode is enabled, changes are written to the keyboard immediately. Although each change is written only once and only the modified data is sent, making many individual changes can result in unnecessary flash writes and reduce the memory's lifespan.\n\n" +
          "Recommended: Use Draft mode when making multiple changes. All changes are then sent to the keyboard in a single operation when you click Send.\n\n" +
          "Use Live mode only when making occasional changes.",
        confirmLabel: "Turn on Live",
      });
      if (yes) io.setLive(true);
    },
  };

  async function discardAll() {
    const done = await io.discard();
    if (!done.ok) showToast(`Nothing was discarded: ${done.message}`, { tone: "danger" });
    return done.ok;
  }
}

export type Draft = ReturnType<typeof useDraft>;
