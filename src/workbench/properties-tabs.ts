// Layout properties' tabs (ui/properties/LayoutProperties.tsx) and which of them
// a keyboard or file offers, asked of capabilities: one rule for the window and
// for "What do you want to do?" (workbench/what-you-want.ts). Pure.

import type { CapabilityId } from "../capabilities";

export type PropertiesTab = "details" | "options" | "overview" | "layers" | "status" | "effects" | "studio" | "insights";

/** The tabs offered, in the window's order. `connected`: a keyboard, not a file. */
export function propertiesTabsOffered(has: (capability: CapabilityId) => boolean, connected: boolean): PropertiesTab[] {
  const offered: Record<PropertiesTab, boolean> = {
    details: true,
    options: true,
    overview: has("lighting.state"),
    layers: has("lighting.scenes"),
    status: has("lighting.rules") || has("lighting.compiled"),
    effects: has("lighting.extension") || has("lighting.state"),
    studio: has("lighting.scenes") || has("lighting.program"),
    insights: connected,
  };
  return (Object.keys(offered) as PropertiesTab[]).filter((tab) => offered[tab]);
}
