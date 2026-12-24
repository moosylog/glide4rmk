// The keys of an opened file that changed since it was opened or last saved.
// The canvas marks them as it marks a keyboard's drafted keys (ADR 0104).

import { useMemo } from "react";
import { isDrafted } from "../../workbench";
import { changedItems } from "../../workbench/draft/base";
import type { SyncItem } from "../../sync/items";
import type { WorkbenchState } from "../../workbench/state";
import { useWorkbench } from "./state";
import { createWorkbenchStore, useWorkbenchStore } from "./workbench-store";

/** What the file on screen was opened or saved with; null with a keyboard. */
export const savedWant = createWorkbenchStore<WorkbenchState["want"] | null>(null);

/** Whether an item still has to go somewhere: to the keyboard, or into the file. */
export function useUnwritten(): (item: SyncItem) => boolean {
  const { state } = useWorkbench();
  const saved = useWorkbenchStore(savedWant);
  const changed = useMemo(() => (saved ? changedItems(saved, state.want) : null), [saved, state.want]);
  return (item) => (changed ? changed(item) : isDrafted(state, item));
}
