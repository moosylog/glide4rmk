// Properties → Room: how much still fits (ui/properties/RoomSection.tsx).

import type { Term } from "./terms";

export const ROOM_TERMS = {
  "room.help": { technical: "How much still fits on the keyboard.", friendly: "How much more fits on your keyboard." },
  "room.free": { technical: "Changing what a key does uses none of these tables.", friendly: "Changing what a key does uses no room." },
  "room.check": { technical: "Check these", friendly: "Check these" },
  "room.plenty": { technical: "Plenty of room", friendly: "Plenty of room" },
  "room.more": { technical: "{count} more", friendly: "{count} more" },
  "room.used": { technical: "{used} of {capacity}", friendly: "{used} of {capacity}" },
  "room.show": { technical: "Show", friendly: "Show" },
  "room.unused": { technical: "{count} not used", friendly: "{count} not used" },
  "room.characters": { technical: "About {count} more characters", friendly: "About {count} more characters" },
  "room.full": { technical: "Full: {used} of {capacity}", friendly: "Full: {used} of {capacity}" },
  "room.nearly": { technical: "Almost full: {used} of {capacity}", friendly: "Almost full: {used} of {capacity}" },
  "room.noHand": {
    technical: "{count} keys do not fit: all profiles together hold {capacity}.",
    friendly: "{count} keys do not fit: your keyboard holds {capacity} for all tap timings together.",
  },
  "room.keyLights": { technical: "Scene cells", friendly: "Key lights" },
  "room.differentLights": { technical: "Scene styles", friendly: "Different lights" },
  "room.macroText": { technical: "Macro buffer (bytes)", friendly: "Macro text (bytes)" },
  "room.macros": { technical: "Macros", friendly: "Macros" },
  "room.combos": { technical: "Combos", friendly: "Combos" },
  "room.morse": { technical: "Morse", friendly: "Tap patterns" },
  "room.forks": { technical: "Forks", friendly: "Modifier Swap" },
  "room.layers": { technical: "Layers", friendly: "Layers" },
  "room.holdKeys": { technical: "Hold-trigger keys, all profiles", friendly: "Hold keys, all tap timings" },
  "room.rules": { technical: "Lighting rules", friendly: "Status lights" },
  "room.timings": { technical: "Profiles", friendly: "Tap timings" },
  "limits.keyboard": {
    technical: "Limits last reported by a keyboard of this board.",
    friendly: "These are the limits your keyboard last reported.",
  },
  "limits.standard": {
    technical: "Standard firmware limits for this board.",
    friendly: "These are the limits of the standard software for this keyboard.",
  },
} satisfies Record<string, Term>;
