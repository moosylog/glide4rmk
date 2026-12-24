// The height that holds the editor's column of tabs whole, as TabColumn.tsx
// measured it: it differs with the machine's fonts and the labels' wrapping, so
// it is never a fixed number. The panel below the board starts that high
// (Workbench.tsx). Only grows, so the panel holds still from tab to tab.

import { createWorkbenchStore, useWorkbenchStore } from "../workbench-store";

const store = createWorkbenchStore(0);

export const reportTabColumnHeight = (height: number) => {
  if (height > store.get()) store.set(Math.ceil(height));
};

export const useTabColumnHeight = () => useWorkbenchStore(store);
