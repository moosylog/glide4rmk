// What the draft does on its own around the screen, mounted once per workbench:
// - offers back the draft kept from an earlier visit with this keyboard (the
//   workbench keeps it, workbench/keeping.ts), until it is restored or forgotten;
// - saves what waits to be kept at once when the page or the workbench goes away;
// - asks before the page closes while changes are not on the keyboard;
// - in Live mode, sends what waits in the draft at once when the page is
//   hidden; once edits pause the workbench sends it itself (workbench/host.ts, ADR 0022).

import { useEffect, useRef } from "react";
import { useWorkbench } from "../shared/state";
import { liveSendDue } from "../../workbench/draft/selectors";
import { earlierDraft, setEarlier } from "./earlier";
import { useDraft } from "./useDraft";
import { useLink } from "./link";
import { inDraft } from "../../model/link-state";

export function DraftKeeper() {
  const { state, io, keeping } = useWorkbench();
  const draft = useDraft();

  // The draft from before, offered while this one has no changes; once the
  // offer is settled (restored or forgotten) the workbench keeps this one again.
  useEffect(() => {
    const kept = keeping.earlier();
    setEarlier(kept && draft.size === 0 ? kept : null);
    const settled = earlierDraft.subscribe(() => {
      if (!earlierDraft.get()) keeping.settleEarlier();
    });
    return () => {
      settled();
      setEarlier(null);
    };
    // Once per workbench.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keeping]);

  // A reconnect opens a new workbench from a fresh read, so the draft crosses
  // over only through the kept copy: what waits goes at once on unmount and pagehide.
  useEffect(() => {
    window.addEventListener("pagehide", keeping.flush);
    return () => {
      window.removeEventListener("pagehide", keeping.flush);
      keeping.flush();
    };
  }, [keeping]);

  // Without the keyboard, everything waits in the draft (ADR 0012).
  const { lost } = useLink();
  const drafting = inDraft(state);
  useEffect(() => {
    if (lost && !drafting) io.setLive(false);
  }, [lost, drafting, io]);

  // Ask before closing the page with changes not on the keyboard.
  useEffect(() => {
    if (draft.offline || draft.size === 0) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft.offline, draft.size]);

  // Live: what waits goes once edits pause (the workbench's own pause,
  // workbench/host.ts), and at once when the page is hidden or closed (ADR 0012).
  const due = !draft.offline && liveSendDue(state);
  const flush = useRef(draft.flush);
  flush.current = draft.flush;
  useEffect(() => {
    if (!due) return;
    const leave = () => {
      if (document.visibilityState === "hidden") void flush.current();
    };
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("pagehide", leave);
    };
  }, [due]);

  return null;
}
