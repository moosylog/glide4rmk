// Layout properties' tabs (ui/properties/LayoutProperties.tsx) and which of them
// a keyboard or file offers, asked of capabilities: one rule for the window and
// for "What do you want to do?" (workbench/what-you-want.ts). Pure.

import type { CapabilityId } from "../capabilities";

export type PropertiesTab = "details" | "room" | "options" | "studio" | "insights";

/** The tabs of the Lights panel under the board (ui/lighting/LightsEditor.tsx): Effects, Key colors, Status. */
export type LightsTab = "all" | "key" | "status";

/** Whether the keyboard has anything the Lights board and panel are for. */
export const hasLighting = (has: (capability: CapabilityId) => boolean): boolean =>
  (["lighting.state", "lighting.extension", "lighting.scenes", "lighting.rules", "lighting.compiled"] as const).some(has);

/** The tabs offered, in the window's order. `connected`: a keyboard, not a file. */
export function propertiesTabsOffered(has: (capability: CapabilityId) => boolean, connected: boolean): PropertiesTab[] {
  const offered: Record<PropertiesTab, boolean> = {
    details: true,
    room: true,
    options: true,
    studio: has("lighting.scenes") || has("lighting.program"),
    insights: connected,
  };
  return (Object.keys(offered) as PropertiesTab[]).filter((tab) => offered[tab]);
}
