// "What do you want to do?" (ui/want/, workbench/what-you-want.ts), in both
// voices (ADR 0006, 0040): GLIDE's words for the window, and each place's
// title (`want.<place>`) and the line under it (`want.<place>.tip`). Friendly
// names what a thing does; RMK adds the firmware's word. Part of the one table
// in ./terms.ts.

import type { Term } from "./terms";

const both = (text: string): Term => ({ technical: text, friendly: text });

export const WANT_TERMS = {
  "want.button": both("What do you want to do?"),
  "want.buttonTitle": both("What do you want to do? Search Flows and the app's screens"),
  "want.placeholder": both("What do you want to do? Try “home row mods”, “swap keys”, “change the lights”…"),
  "want.placeholderNoLights": both("What do you want to do? Try “home row mods”, “swap keys”…"),
  "want.intro": {
    technical: "Search Flows Automations and the app's screens, in your own words, not RMK's.",
    friendly: "Search Flows Automations and the app's screens, in your own words.",
  },
  "want.nothing": both("Nothing matches “{query}”. Try other words, or browse Flows Automations."),
  "want.places": both("How do I…"),

  "want.swap-keys": both("Swap two keys"),
  "want.swap-keys.tip": both("Drag one key onto another and the two swap; hold Ctrl, Cmd or Alt as you drop to copy it instead. From the keyboard: Space picks a key up, Space on another puts it there."),
  "want.change-key": both("Change what a key does"),
  "want.change-key.tip": both("Click the key on the board; the key editor below it sets what it sends."),
  "want.hold-key": both("Make a key do something else when held"),
  "want.hold-key.tip": both("Click the key, then set its On Hold in the key editor. For the whole home row at once, search “home row mods”."),
  "want.key-menu": both("Copy or paste a key, or see its other options"),
  "want.key-menu.tip": both("Right-click a key, or long-press it on a touchscreen, for its menu."),
  "want.layers": both("Rename, copy, move or delete a layer"),
  "want.layers.tip": both("Right-click a layer in the side panel, or use its ⋮, for its menu."),
  "want.combos": { technical: "Make keys pressed together do something (combos)", friendly: "Make keys pressed together do something" },
  "want.combos.tip": both("In Combos, add one and pick its keys on the board."),
  "want.morse": { technical: "Make a key do something else when tapped twice (morse)", friendly: "Make a key do something else when tapped twice" },
  "want.morse.tip": {
    technical: "Click the key and set its On Double Tap in the key editor, or make a morse entry in Morse.",
    friendly: "Click the key and set its On Double Tap in the key editor, or make one in Tap patterns.",
  },
  "want.macros": { technical: "Make a key type text or a sequence (macro)", friendly: "Make a key type text or a sequence" },
  "want.macros.tip": both("Make a macro in Macros, then put it on a key."),
  "want.forks": { technical: "Make a key send something else while Shift is held (fork)", friendly: "Make a key send something else while Shift is held" },
  "want.forks.tip": {
    technical: "Make a fork in Forks: what the key sends, and what it sends instead while Shift or another modifier is held.",
    friendly: "Make one in Modifier Swap: what the key sends, and what it sends instead while Shift or another modifier is held.",
  },
  "want.profiles": { technical: "Tune how long a key must be held (tap-hold profiles)", friendly: "Tune how long a key must be held" },
  "want.profiles.tip": { technical: "Profiles holds the tap-hold timings keys share.", friendly: "Tap timing holds the timings keys share." },
  "want.usage": both("See all your behaviors and where they are used"),
  "want.usage.tip": both("All your behaviors lists each one with the keys that use it."),
  "want.transforms": { technical: "Swap Ctrl and GUI for another operating system", friendly: "Swap Ctrl and Cmd for a Mac or a PC" },
  "want.transforms.tip": { technical: "Transforms rewrite the whole keymap at once: one change, one Undo.", friendly: "Quick changes rewrite the whole keymap at once: one change, one Undo." },
  "want.bluetooth": { technical: "Pair a host or switch BLE profile", friendly: "Pair a computer or switch to another" },
  "want.bluetooth.tip": { technical: "Properties → This keyboard lists the BLE profiles: switch, or clear a bond.", friendly: "This keyboard lists your Bluetooth profiles: type to another computer, or forget one." },
  "want.device": { technical: "Battery and firmware", friendly: "Check the battery or update the firmware" },
  "want.device.tip": both("In Properties → This keyboard."),
  "want.test-keys": both("Test the keys"),
  "want.test-keys.tip": both("In Properties → Test keys."),
  "want.layout-name": both("Change the layout's name or its keyboard"),
  "want.layout-name.tip": both("In Properties → Details: the sliders beside the layout's name."),
  "want.room": both("See how much more fits"),
  "want.room.tip": both("In Properties → Room."),
  "want.firmware-options": both("Change keyboard-wide timings"),
  "want.firmware-options.tip": both("In Properties → Timings. The defaults suit most people."),
  "want.lights": both("Change the lights"),
  "want.lights.tip": { technical: "RGB → Effects, under the board, switches them on or off; click a key there to give it a color.", friendly: "Lights → Effects, under the board, switches them on or off; click a key there to give it a color." },
  "want.layer-lights": both("Light each layer its own way"),
  "want.layer-lights.tip": { technical: "RGB → Per key clears or copies each layer's lights.", friendly: "Lights → Colors clears or copies each layer's lights." },
  "want.status-lights": both("Show the battery, Caps Lock or the connection on the lights"),
  "want.status-lights.tip": { technical: "RGB → Indicators has the ready-made setups and your own rules.", friendly: "Lights → Status has the ready-made setups and your own rules." },
  "want.effects": both("Run a lighting effect"),
  "want.effects.tip": { technical: "RGB → Effects has them, and the second effect.", friendly: "Lights → Effects has them, and the second effect." },
  "want.studio": both("Run your own effect from RGB Studio (experimental)"),
  "want.studio.tip": both("RGB Studio runs an effect on the keyboard or puts it on a layer. It is experimental: an effect may look different or not work."),
  "want.touchpad": both("Set up {pad}"),
  "want.touchpad.tip": both("Choose what moving your finger does: move the pointer, scroll, press arrow keys …, everywhere or on one layer."),
} as const satisfies Record<string, Term>;
