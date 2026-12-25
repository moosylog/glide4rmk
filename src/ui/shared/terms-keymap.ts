// The keymap, side panel, combos, transforms and Review & send words, in both
// voices (ADR 0006, 0040). Part of the one table in ./terms.ts, kept apart so
// each file stays short.

import type { Term } from "./terms";

export const KEYMAP_TERMS = {
  // Side panel & top bar drawer (ui/sidepanel/, ui/TopBar.tsx)
  "layers.heading": { technical: "Layers", friendly: "Layers" },
  "keys.stagedNote": { technical: "In the draft: goes to the keyboard when you send", friendly: "In the draft: goes to the keyboard when you send" },
  "keys.changedNote": { technical: "Changed since this file was last saved", friendly: "Changed since this file was last saved" },
  "file.nextStep": {
    technical: "To put it on your keyboard: close this file, connect the keyboard, import this file, then send.",
    friendly: "To put it on your keyboard: close this file, connect the keyboard, import this file, then send.",
  },
  "layers.add": { technical: "+ Add layer", friendly: "+ Add layer" },
  "layers.full": { technical: "All {max} layers are in use", friendly: "All {max} layers are in use" },
  "layers.busy": { technical: "Wait for the layer change in progress", friendly: "Wait for the layer change in progress" },
  "layers.notAdded": { technical: "No layer was added: {why}", friendly: "No layer was added: {why}" },
  // Under a layer row that cannot be reached (workbench/usage.ts' layerReach).
  // What a key does, where it is only told (ui/keymap/KeySummary.tsx).
  "keys.doesNothing": { technical: "No action", friendly: "Does nothing" },
  "keys.sameAsBelow": { technical: "Transparent: falls through to the layer below", friendly: "Same as the layer below" },
  // A key of standard RMK's this app does not know (model/wire/keys.ts, Unknown).
  "keys.unknown": { technical: "A key GLIDE4RMK does not know, most likely a sticky key", friendly: "A key GLIDE4RMK does not know" },
  "keys.unknownNote": {
    technical: "It stays as it is on the keyboard and is not in a saved file. Pick an action to replace it.",
    friendly: "It keeps working on your keyboard, but is not in a saved file. Pick an action to replace it.",
  },
  "review.moreKeys": { technical: "and {count} more", friendly: "and {count} more" },
  // The key editor's tabs and the headings over their three groups (EditorPanel.tsx).
  "editor.group.pressed": { technical: "Keymap", friendly: "On press" },
  "editor.group.lights": { technical: "RGB", friendly: "Lights" },
  "editor.group.screen": { technical: "Editor only", friendly: "App only" },
  "editor.tab.pick": { technical: "Keycode", friendly: "Key" },
  "editor.tab.layer": { technical: "Layer", friendly: "Layer" },
  "editor.tab.behaviors": { technical: "Behaviors", friendly: "Actions" },
  "editor.tab.appearance": { technical: "Decorations", friendly: "Appearance" },
  "layers.reachEmpty": { technical: "Not on a key yet. Pick a key, then Keymap → Layer.", friendly: "Not on a key yet. Pick a key, then On press → Layer." },
  "layers.reachNothing": { technical: "Nothing activates this layer", friendly: "No key turns this layer on" },
  "layers.reachFrom": {
    technical: "Activated only from {where}, which nothing reaches",
    friendly: "Turned on only from {where}, which no key reaches",
  },
  "topbar.more": { technical: "More", friendly: "More" },
  "sidepanel.title": { technical: "Layers and combos", friendly: "Layers and combos" },

  // Combos: side panel cards/list (ui/sidepanel/) and the combo editor (ui/keymap/ComboEditor.tsx)
  "combo.edit": { technical: "Edit on the keyboard", friendly: "Edit on the keyboard" },
  "combo.name": { technical: "Combo name", friendly: "Combo name" },
  "combo.deleted": { technical: "Combo {name} deleted", friendly: "Combo {name} deleted" },
  "combo.create": { technical: "Create combo", friendly: "Create combo" },
  "combo.allLayers": { technical: "All Layers", friendly: "Any layer" },
  "combo.everyLayer": { technical: "Every layer", friendly: "Every layer" },
  "combo.empty": {
    technical: "No combos yet. A combo fires an action when several keys are pressed together.",
    friendly: "No combos yet. A combo does something when several keys are pressed together.",
  },
  "combo.used": { technical: "{used} of {capacity} used", friendly: "{used} of {capacity} used" },
  "combo.noOutput": { technical: "No action", friendly: "Does nothing yet" },
  "combo.needsKey": { technical: "Needs another key", friendly: "Needs another key" },
  "combo.duplicateKeys": { technical: "Duplicate keys", friendly: "Same keys as another combo" },
  "combo.keyCount": { technical: "{count} keys", friendly: "{count} keys" },
  "combo.triggers": { technical: "Trigger actions", friendly: "Triggered by" },
  "combo.addTrigger": { technical: "Add a trigger…", friendly: "Add a key…" },
  "combo.pickTrigger": { technical: "Pick the action that triggers this combo", friendly: "Pick a key this combo watches for" },
  "combo.removeTrigger": { technical: "Remove trigger", friendly: "Take out" },
  "combo.window": { technical: "Combo timeout…", friendly: "Press-within time…" },
  "combo.windowHint": { technical: "How close together the keys must land: set in Properties → Timings.", friendly: "How close together the keys must be pressed: set in Properties → Timings." },
  "combo.matching": { technical: "Match keys", friendly: "Find the keys" },
  "combo.matchActions": { technical: "Match actions", friendly: "By what keys type" },
  "combo.matchPositions": { technical: "Match positions", friendly: "By key position" },

  // Keymap quick menu & hover card (ui/keymap/KeymapCenter.tsx, KeyHoverCard.tsx)
  "keyMenu.details": { technical: "Show details…", friendly: "Show details…" },
  "keyMenu.transparent": { technical: "Same as layer below", friendly: "Same as layer below" },
  // A key's appearance, in GLIDE's two voices (its Friendly and ZMK words).
  "appearance.apply": { technical: "Apply", friendly: "Apply" },
  "appearance.swatchBackground": { technical: "Background", friendly: "Background" },
  "appearance.swatchColor": { technical: "Color", friendly: "Color" },
  "appearance.background": { technical: "background", friendly: "Background" },
  "appearance.color": { technical: "color", friendly: "Color" },
  "appearance.icon": { technical: "icon", friendly: "Icon" },
  "appearance.label": { technical: "label", friendly: "Label" },
  "appearance.description": { technical: "description", friendly: "Description" },
  "keyMenu.clear": { technical: "Clear key", friendly: "Clear key" },
  "keyHover.comboOne": { technical: "In 1 combo", friendly: "In 1 combo" },
  "keyHover.comboMany": { technical: "In {count} combos", friendly: "In {count} combos" },

  // Transforms / Quick changes (ui/advanced/TransformsTab.tsx)
  "transform.osSwap.title": { technical: "Swap Ctrl ↔ GUI", friendly: "Swap Ctrl and Command / Win" },
  "transform.osSwap.desc": {
    technical:
      "Converts a PC-style keymap to its macOS counterpart (and back — the swap is its own inverse). Rewrites every binding that names Ctrl or GUI: keys on all layers, combos, morse slots, forks, and macro steps. One step to undo.",
    friendly:
      "Switches a PC layout to macOS shortcuts (and back — running it again swaps back). Updates every key, combo, tap pattern, modifier swap, and macro that uses Ctrl or Command / Win. One step to undo.",
  },
  "transform.osSwap.run": { technical: "Swap everywhere", friendly: "Swap shortcuts" },
  "transform.breakdown": {
    technical: "{keys} key {keyWord}, {tables} combo/morse/fork/macro {tableWord}",
    friendly: "{keys} {keyWord}, {tables} combo, tap pattern, modifier swap or macro {tableWord}",
  },
  "transform.failed": { technical: "Transform failed: {message}", friendly: "Quick change failed: {message}" },

  // Review & send (ui/draft/ReviewWindow.tsx)
  "review.atOnce": {
    technical: "The Device screen's Bluetooth, auto-switch and split latency write at once; the rest waits for Send.",
    friendly: "The Keyboard screen's Bluetooth and split settings save at once; the rest waits for Send.",
  },
  "review.guardOne": { technical: "Guard found 1 problem", friendly: "Guard found 1 problem" },
  "review.guardMany": { technical: "Guard found {count} problems", friendly: "Guard found {count} problems" },
  "review.guardWhy": { technical: "Something here will not work as set. You can still send.", friendly: "Something here will not work. You can still send." },
  "review.guardOpen": { technical: "Open Guard", friendly: "Open Guard" },
  "review.keysOn": { technical: "Keys on {layer}", friendly: "Keys on {layer}" },
  "review.encodersOn": { technical: "Encoders on {layer}", friendly: "Knobs on {layer}" },
  "review.encoderOne": { technical: "1 encoder", friendly: "1 knob" },
  "review.encoderMany": { technical: "{count} encoders", friendly: "{count} knobs" },
  "review.morseOne": { technical: "1 entry", friendly: "1 tap pattern" },
  "review.morseMany": { technical: "{count} entries", friendly: "{count} tap patterns" },
  "review.forkOne": { technical: "1 fork", friendly: "1 modifier swap" },
  "review.forkMany": { technical: "{count} forks", friendly: "{count} modifier swaps" },
  "review.layerNames": { technical: "Layer names and order", friendly: "Layer names and order" },
  "review.layersChanged": { technical: "Layers: {parts}", friendly: "Layers: {parts}" },
  "review.profiles": { technical: "Tap-hold profiles", friendly: "Tap timing" },
  "review.pointing": { technical: "Pointing", friendly: "Pointing" },
  "review.settings": { technical: "Keyboard settings", friendly: "Keyboard settings" },
} as const satisfies Record<string, Term>;
