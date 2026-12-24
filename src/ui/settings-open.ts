// Whether the Settings panel is open: its gear opens it, and so does the
// phone's ⋮ menu (PhoneTools.tsx). Ends with the workbench.

import { createWorkbenchStore, useWorkbenchStore } from "./shared/workbench-store";

const open = createWorkbenchStore(false);

export const setSettingsOpen = (next: boolean): void => open.set(next);
export const useSettingsOpen = (): boolean => useWorkbenchStore(open);
