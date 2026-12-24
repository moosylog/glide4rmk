// Whether a layout file has changes that are not in a saved file yet, and the
// browser's own question before a reload or a closed tab loses them. A file
// only: with a keyboard the draft is kept and asked about (ui/draft/).

import { useCallback, useEffect, useMemo, useState } from "react";
import { sameValue } from "../../model/deep-equal";
import type { WorkbenchState } from "../../workbench/state";
import { savedWant } from "./saved-file";

/** What a saved file holds, compared with what is on screen. */
export interface SavedContent {
  want: WorkbenchState["want"];
  notes: WorkbenchState["notes"];
  name: string;
}

export function useUnsaved(offline: boolean, { want, notes }: WorkbenchState, name: string) {
  // The layout as opened counts as saved: the file it came from holds it.
  const [saved, setSaved] = useState<SavedContent>(() => ({ want, notes, name }));
  const unsaved = useMemo(
    () => offline && !(saved.name === name && sameValue(saved.want, want) && sameValue(saved.notes, notes)),
    [offline, saved, want, notes, name],
  );

  // The canvas marks the keys that are not in the saved file.
  useEffect(() => savedWant.set(offline ? saved.want : null), [offline, saved]);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved]);

  /** `content` is now in a file. */
  const markSaved = useCallback((content: SavedContent) => setSaved(content), []);
  return { unsaved, markSaved };
}
