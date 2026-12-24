// A draft kept from an earlier visit with this keyboard, offered back (by the
// status chip) until it is restored or forgotten. The draft keeper sets it for
// each keyboard, and it ends with the workbench (ui/shared/workbench-store.ts).

import { useWorkbench } from "../shared/state";
import { showToast } from "../shared/messages/store";
import type { KeptDraft } from "../../workbench/draft/changes";
import { createWorkbenchStore, useWorkbenchStore } from "../shared/workbench-store";

/** A draft kept from an earlier visit, offered back until restored or forgotten. */
export const earlierDraft = createWorkbenchStore<KeptDraft | null>(null);
export const setEarlier = (next: KeptDraft | null) => earlierDraft.set(next);
export function useEarlierDraft(): KeptDraft | null {
  return useWorkbenchStore(earlierDraft);
}

/** Puts a kept draft back on top of what the keyboard has now, then forgets the offer. */
export function useRestoreEarlier() {
  const { io } = useWorkbench();
  return {
    /** Guard speaks for itself; any other refusal (a Send running) is said here, and the offer stays. */
    async restore(kept: KeptDraft) {
      const done = await io.restoreDraft(kept);
      if (done.ok) {
        setEarlier(null);
        if (done.notes) showToast(done.notes.join(" "));
      } else if (!done.guarded) showToast(`The earlier changes were not put back: ${done.message}`, { tone: "danger" });
    },
    forget(kept: KeptDraft) {
      io.forgetDraft(kept);
      setEarlier(null);
    },
  };
}
