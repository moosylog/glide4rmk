// The tabs of the panel below the keyboard (EditorPanel.tsx): one list in three
// headed groups, what a key does when pressed, the keyboard's lights and what
// only the screen shows (ADR 0109, 0113).

import type { TermId } from "../terms";

/** The last three are the Lights panel's own (ui/lighting/LightsEditor.tsx). */
export type EditorTab = "pick" | "layer" | "behaviors" | "appearance" | "all" | "key" | "status";

export type KeyTab = Extract<EditorTab, "pick" | "layer" | "behaviors" | "appearance">;

/** The tabs a key or combo editor fills itself. */
export const KEY_TABS: readonly KeyTab[] = ["pick", "layer", "behaviors", "appearance"];

/** The groups in the order shown; one with no tab offered has no heading. */
export const TAB_GROUPS: readonly { heading: TermId; tabs: readonly EditorTab[] }[] = [
  { heading: "editor.group.pressed", tabs: ["pick", "layer", "behaviors"] },
  { heading: "editor.group.lights", tabs: ["all", "key", "status"] },
  { heading: "editor.group.screen", tabs: ["appearance"] },
];

export const isKeyTab = (tab: EditorTab): tab is KeyTab => (KEY_TABS as readonly EditorTab[]).includes(tab);
