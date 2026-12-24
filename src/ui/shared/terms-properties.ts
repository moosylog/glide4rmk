// The Properties window's own words: its groups and tabs
// (ui/properties/PropertiesNav.tsx).

import type { Term } from "./terms";

export const PROPERTIES_TERMS = {
  "properties.group.layout": { technical: "Layout", friendly: "Layout" },
  "properties.group.keyboard": { technical: "Keyboard", friendly: "Keyboard" },
  "properties.details": { technical: "Details", friendly: "Details" },
  "properties.details.help": { technical: "The layout's name and the keyboard it is for.", friendly: "The layout's name and the keyboard it is for." },
  "properties.room": { technical: "Room", friendly: "Room" },
  "properties.room.help": { technical: "How much still fits on the keyboard.", friendly: "How much more fits on your keyboard." },
  "properties.timings": { technical: "Timings", friendly: "Timings" },
  "properties.timings.help": {
    technical: "Keyboard-wide timings. The defaults suit most people; morse entries can override tap timings per key.",
    friendly: "Timings for the whole keyboard. The defaults suit most people; a tap pattern can have its own.",
  },
  "properties.studio": { technical: "RGB Studio", friendly: "RGB Studio" },
  "properties.studio.help": {
    technical: "An effect from RGB Studio on the keyboard: run as it is where the firmware takes effect programs, or put on a layer.",
    friendly: "An effect from RGB Studio on your keyboard: run it as it is where your keyboard can, or put it on a layer.",
  },
  "properties.keyboard": { technical: "This keyboard", friendly: "This keyboard" },
  "properties.keyboard.help": {
    technical: "Device settings: each change is written at once, not drafted.",
    friendly: "Changes here happen right away.",
  },
  "properties.testkeys": { technical: "Test keys", friendly: "Test keys" },
  "properties.testkeys.help": { technical: "Which switches the keyboard's matrix sees pressed.", friendly: "Check that every key works." },
} satisfies Record<string, Term>;
