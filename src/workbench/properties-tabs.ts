// the Properties window's tabs (ui/properties/LayoutProperties.tsx) and which of them
// a keyboard or file offers, asked of capabilities: one rule for the window and
// for "What do you want to do?" (workbench/what-you-want.ts). Pure.

import type { CapabilityId } from "../capabilities";

export type PropertiesTab = "details" | "room" | "options" | "studio" | "keyboard" | "testkeys";

/** A tab's words in ui/shared/terms-properties.ts; the timings tab keeps its old id. */
export const tabTerm = (tab: PropertiesTab) => `properties.${tab === "options" ? "timings" : tab}` as const;

/** The tabs of the Lights panel under the board (ui/lighting/LightsEditor.tsx): Effects, Key colors, Status. */
export type LightsTab = "all" | "key" | "status";

/** Whether the keyboard has anything the Lights board and panel are for. */
export const hasLighting = (has: (capability: CapabilityId) => boolean): boolean =>
  (["lighting.state", "lighting.extension", "lighting.scenes", "lighting.rules", "lighting.compiled"] as const).some(has);

/** The window's tabs in order, under their two headings. */
export const PROPERTIES_GROUPS = [
  { id: "layout", tabs: ["details", "room", "options", "studio"] },
  { id: "keyboard", tabs: ["keyboard", "testkeys"] },
] as const satisfies readonly { id: string; tabs: readonly PropertiesTab[] }[];

/** The tabs offered, in the window's order. `connected`: a keyboard, not a file. */
export function propertiesTabsOffered(has: (capability: CapabilityId) => boolean, connected: boolean): PropertiesTab[] {
  const offered: Record<PropertiesTab, boolean> = {
    details: true,
    room: true,
    options: true,
    studio: has("lighting.scenes") || has("lighting.program"),
    keyboard: connected,
    testkeys: connected,
  };
  return (Object.keys(offered) as PropertiesTab[]).filter((tab) => offered[tab]);
}
