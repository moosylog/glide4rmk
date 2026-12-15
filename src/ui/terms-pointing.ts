// The touchpad words (ui/pointing/: the pad on the canvas and its window), in
// both voices (ADR 0006, 0040). Friendly follows GLIDE's touchpad window;
// RMK names the firmware's modes and numbers. Part of the one table in ./terms.ts.

import type { Term } from "./terms";

export const POINTING_TERMS = {
  // The pad on the canvas: its name, then what it does on the open layer, then this.
  "pad.configure": { technical: "click to configure", friendly: "click to configure" },
  "pad.unread": { technical: "settings not read", friendly: "settings not read" },
  "pad.onLayer": { technical: "{summary} on {layer}", friendly: "{summary} on {layer}" },
  // The window's rail.
  "pad.default": { technical: "Default — all other layers", friendly: "Default — all other layers" },
  "pad.defaultSub": { technical: "the same everywhere", friendly: "the same everywhere" },
  "pad.defaultSubSome": { technical: "except the layers below", friendly: "except the layers below" },
  "pad.addLayer": { technical: "+ Add a layer…", friendly: "+ Add a layer…" },
  "pad.removeLayer": { technical: "Use the default on {layer} again", friendly: "Use the default on {layer} again" },
  "pad.layerSummary": { technical: "On {layer}: {summary}", friendly: "On {layer}: {summary}" },
  "pad.noRoom": { technical: "No more layers can have their own setting", friendly: "No more layers can have their own setting" },
  // What the pad does.
  "pad.does": { technical: "What the pad does", friendly: "What the pad does" },
  "pad.more": { technical: "More", friendly: "More" },
  // Mode names are RMK's in both voices (ui/pointing/ModeChoice.tsx shows the mode itself); only this one is reworded.
  "pad.mode.CursorRemap": { technical: "CursorRemap", friendly: "Remapped tap" },
  // One line under the choice, for each mode.
  "pad.explain.Cursor": { technical: "Cursor: your finger moves the pointer.", friendly: "Cursor: your finger moves the pointer." },
  "pad.explain.Scroll": { technical: "Scroll: moving your finger scrolls the page, up and down and sideways.", friendly: "Scroll: moving your finger scrolls the page, up and down and sideways." },
  "pad.explain.Sniper": { technical: "Sniper: the cursor moves slowly for precise work.", friendly: "Sniper: the cursor moves slowly for precise work." },
  "pad.explain.Caret": { technical: "Caret: moving your finger presses the arrow keys, to move through text.", friendly: "Caret: moving your finger presses the arrow keys, to move through text." },
  "pad.explain.Drag": { technical: "Drag: tap to grab, move to drag, tap again to let go.", friendly: "Drag: tap to grab, move to drag, tap again to let go." },
  "pad.explain.Press": { technical: "Press: a button is held while your finger is on the pad, so every stroke drags.", friendly: "Press: a button is held while your finger is on the pad, so every stroke drags." },
  "pad.explain.Keypad": { technical: "Keypad: moving your finger presses the keys you choose, one for each direction; a tap can press one more.", friendly: "Keypad: moving your finger presses the keys you choose, one for each direction; a tap can press one more." },
  "pad.explain.CursorRemap": { technical: "Remapped tap: the pointer moves as usual; a tap sends the button you choose.", friendly: "Remapped tap: the pointer moves as usual; a tap sends the button you choose." },
  // The word inside the pad on the canvas, under its icon (GLIDE's Move, Scroll). Scroll and Drag are RMK's word in both voices.
  "pad.word.Cursor": { technical: "Cursor", friendly: "Pointer" },
  "pad.word.Sniper": { technical: "Sniper", friendly: "Precise" },
  "pad.word.Caret": { technical: "Caret", friendly: "Arrows" },
  "pad.word.Press": { technical: "Press", friendly: "Hold-drag" },
  "pad.word.Keypad": { technical: "Keypad", friendly: "Keys" },
  "pad.word.CursorRemap": { technical: "Remap", friendly: "Pointer" },
  // Short summaries, on the canvas and in the title.
  "pad.summary.Cursor": { technical: "Moves the pointer", friendly: "Moves the pointer" },
  "pad.summary.Scroll": { technical: "Scrolls", friendly: "Scrolls" },
  "pad.summary.Sniper": { technical: "Precise pointer", friendly: "Precise pointer" },
  "pad.summary.Caret": { technical: "Arrow keys", friendly: "Arrow keys" },
  "pad.summary.Drag": { technical: "Tap to drag", friendly: "Tap to drag" },
  "pad.summary.Press": { technical: "Drags while touched", friendly: "Drags while touched" },
  "pad.summary.Keypad": { technical: "Presses keys", friendly: "Presses keys" },
  "pad.summary.CursorRemap": { technical: "Pointer, own tap", friendly: "Pointer, own tap" },
  // Speed: GLIDE's seven steps are named in ui/pointing/SpeedField.tsx (plain words used elsewhere too).
  "pad.slower": { technical: "Slower", friendly: "Slower" },
  "pad.faster": { technical: "Faster", friendly: "Faster" },
  "pad.speedAbout": { technical: "About {speed}", friendly: "About {speed}" },
  "pad.speedOff": { technical: "Does not move", friendly: "Does not move" },
  "pad.exact": { technical: "Exact numbers…", friendly: "Exact numbers…" },
  "pad.exactHide": { technical: "Hide exact numbers", friendly: "Hide exact numbers" },
  "pad.num.multiplier": { technical: "{axis} multiplier", friendly: "{axis}: times" },
  "pad.num.divisor": { technical: "{axis} divisor", friendly: "{axis}: divided by" },
  "pad.num.threshold": { technical: "{axis} threshold", friendly: "{axis}: motion per key" },
  "pad.axis.x": { technical: "Left–right", friendly: "Left–right" },
  "pad.axis.y": { technical: "Up–down", friendly: "Up–down" },
  "pad.axis.both": { technical: "Both ways", friendly: "Both ways" },
  "pad.axis.wheel": { technical: "Up–down scrolling", friendly: "Up–down scrolling" },
  "pad.axis.pan": { technical: "Sideways scrolling", friendly: "Sideways scrolling" },
  // Direction, said by what it does (as GLIDE's Reverse up–down, Reverse scroll direction), for the pointer, scrolling or keys.
  "pad.direction": { technical: "Direction", friendly: "Direction" },
  "pad.flip.pointer.x": { technical: "Reverse left–right", friendly: "Reverse left–right" },
  "pad.flip.pointer.y": { technical: "Reverse up–down", friendly: "Reverse up–down" },
  "pad.flip.scroll.x": { technical: "Reverse sideways scrolling", friendly: "Reverse sideways scrolling" },
  "pad.flip.scroll.y": { technical: "Reverse scroll direction", friendly: "Reverse scroll direction" },
  "pad.flip.keys.x": { technical: "Swap the left and right keys", friendly: "Swap the left and right keys" },
  "pad.flip.keys.y": { technical: "Swap the up and down keys", friendly: "Swap the up and down keys" },
  // The picture under them: finger one way, the pointer, the page or the key the other.
  "pad.flipShows": { technical: "Your finger, and what it does now", friendly: "Your finger, and what it does now" },
  "pad.finger": { technical: "Your finger", friendly: "Your finger" },
  "pad.result.pointer": { technical: "the pointer", friendly: "the pointer" },
  "pad.result.scroll": { technical: "the page", friendly: "the page" },
  "pad.result.keys": { technical: "the key", friendly: "the key" },
  // GLIDE's Reset to default and Swap with the other touchpad.
  "pad.reset": { technical: "Reset to default", friendly: "Reset to default" },
  "pad.resetTitle": { technical: "Plain settings: move the pointer at normal speed. Undo brings the old ones back.", friendly: "Plain settings: move the pointer at normal speed. Undo brings the old ones back." },
  "pad.swap": { technical: "Swap with {other}", friendly: "Swap with {other}" },
  "pad.swapTitle": { technical: "Swap all settings between the two touchpads, for example to use the {other} as your main pointer", friendly: "Swap all settings between the two touchpads, for example to use the {other} as your main pointer" },
  "pad.directions": { technical: "Directions that press keys", friendly: "Directions that press keys" },
  // Keys, for Caret and Keypad.
  "pad.keys": { technical: "Keys it presses", friendly: "Keys it presses" },
  "pad.key.keycode_up": { technical: "Moving up", friendly: "Moving up" },
  "pad.key.keycode_down": { technical: "Moving down", friendly: "Moving down" },
  "pad.key.keycode_left": { technical: "Moving left", friendly: "Moving left" },
  "pad.key.keycode_right": { technical: "Moving right", friendly: "Moving right" },
  "pad.key.keycode_tap": { technical: "A tap", friendly: "A tap" },
  "pad.key.nothing": { technical: "Nothing", friendly: "Nothing" },
  // Buttons, by name.
  "pad.button.Drag": { technical: "Button held while dragging", friendly: "Button held while dragging" },
  "pad.button.Press": { technical: "Button held while touched", friendly: "Button held while touched" },
  "pad.button.CursorRemap": { technical: "A tap sends", friendly: "A tap sends" },
  "pad.button.left": { technical: "Left click", friendly: "Left click" },
  "pad.button.right": { technical: "Right click", friendly: "Right click" },
  "pad.button.middle": { technical: "Middle click", friendly: "Middle click" },
  "pad.button.back": { technical: "Back button", friendly: "Back button" },
  "pad.button.forward": { technical: "Forward button", friendly: "Forward button" },
  "pad.buttonSub.middle": { technical: "the wheel", friendly: "the wheel" },
  "pad.buttonSub.back": { technical: "thumb button 4", friendly: "thumb button 4" },
  "pad.buttonSub.forward": { technical: "thumb button 5", friendly: "thumb button 5" },
  "pad.mouseHint": { technical: "Click a part of the mouse", friendly: "Click a part of the mouse" },
  "pad.thumbNote": {
    technical: "Back and Forward are the thumb buttons on the side of most mice. Where they sit differs per mouse; in a browser they usually go back and forward a page.",
    friendly: "Back and Forward are the thumb buttons on the side of most mice. Where they sit differs per mouse; in a browser they usually go back and forward a page.",
  },
  "pad.button.none": { technical: "Nothing", friendly: "Nothing" },
  "pad.button.other": { technical: "Another button, kept as it is", friendly: "Another button, kept as it is" },
  // Settings the window does not show.
  "pad.hiddenOne": {
    technical: "This setup also has 1 advanced setting not shown here; it is kept exactly as it is.",
    friendly: "This setup also has 1 advanced setting not shown here; it is kept exactly as it is.",
  },
  "pad.hiddenMany": {
    technical: "This setup also has {count} advanced settings not shown here; they are kept exactly as they are.",
    friendly: "This setup also has {count} advanced settings not shown here; they are kept exactly as they are.",
  },
  // When the keyboard's settings could not be read, or it has none.
  "pad.readFailed": { technical: "Could not read this keyboard's pointing configuration: {error}", friendly: "Could not read this keyboard's touchpad settings: {error}" },
  "pad.retry": { technical: "Read again", friendly: "Read again" },
  "pad.notSetUp": { technical: "This touchpad has no settings yet: it works as the keyboard's firmware sets it up.", friendly: "This touchpad has no settings yet: it works as the keyboard's firmware sets it up." },
  "pad.setUp": { technical: "Set it up here", friendly: "Set it up here" },
  // A fitted touchpad module the keyboard's firmware does not drive (ADR 0081).
  "pad.noDriverShort": { technical: "fitted; the firmware has no driver for it yet", friendly: "fitted; the keyboard cannot use it yet" },
  "pad.noDriver": {
    technical: "This keyboard's RMK firmware has no driver for touchpad modules yet: no pointing device answers for the {label}, so there is nothing here to set up. Your layout keeps that it is fitted (Layout properties → Details → Add-ons).",
    friendly: "This keyboard's firmware cannot use touchpad modules yet, so the {label} has no settings to make here. Your layout keeps that it is fitted (Layout properties → Details → Add-ons).",
  },
  "pad.noDriverWhen": {
    technical: "Once the firmware drives the module, its pointing device opens here with every setting a built-in touchpad has.",
    friendly: "Once it can, this window sets it up as it does a built-in touchpad: what it does, its speed, its direction, per layer.",
  },
  "pad.noConfig": {
    technical: "This firmware does not expose runtime pointing configuration, so this touchpad cannot be set up here.",
    friendly: "This keyboard does not let its touchpads be set up from here.",
  },
} as const satisfies Record<string, Term>;
