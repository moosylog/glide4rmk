// The touchpad words (ui/pointing/: the pad on the canvas and its window), in
// both voices (ADR 0006, 0040). Friendly follows GLIDE's touchpad window;
// RMK names the firmware's modes and numbers. Part of the one table in ./terms.ts.

import type { Term } from "./terms";

export const POINTING_TERMS = {
  // The pad on the canvas: its name, then what it does on the open layer, then this.
  "pad.configure": { technical: "click to configure", friendly: "click to configure" },
  "pad.unread": { technical: "not read", friendly: "settings not read" },
  "pad.onLayer": { technical: "{summary} on {layer}", friendly: "{summary} on {layer}" },
  // The window's rail.
  "pad.default": { technical: "Default — all other layers", friendly: "Default — all other layers" },
  "pad.defaultSub": { technical: "Device mode", friendly: "the same everywhere" },
  "pad.defaultSubSome": { technical: "Overridden below", friendly: "except the layers below" },
  "pad.addLayer": { technical: "+ Add a layer override…", friendly: "+ Add a layer…" },
  "pad.removeLayer": { technical: "Remove the {layer} override", friendly: "Use the default on {layer} again" },
  "pad.layerSummary": { technical: "On {layer}: {summary}", friendly: "On {layer}: {summary}" },
  "pad.noRoom": { technical: "All {capacity} overrides are in use", friendly: "No more layers can have their own setting" },
  // What the pad does.
  "pad.does": { technical: "Mode", friendly: "What the pad does" },
  "pad.more": { technical: "More", friendly: "More" },
  // Mode names are RMK's in both voices (ui/pointing/ModeChoice.tsx shows the mode itself); only this one is reworded.
  "pad.mode.CursorRemap": { technical: "CursorRemap", friendly: "Remapped tap" },
  // One line under the choice, for each mode.
  "pad.explain.Cursor": { technical: "Cursor: motion moves the pointer.", friendly: "Cursor: your finger moves the pointer." },
  "pad.explain.Scroll": { technical: "Scroll: Y motion turns the wheel, X motion pans.", friendly: "Scroll: moving your finger scrolls the page, up and down and sideways." },
  "pad.explain.Sniper": { technical: "Sniper: cursor motion, divided for precision.", friendly: "Sniper: the cursor moves slowly for precise work." },
  "pad.explain.Caret": { technical: "Caret: accumulated motion emits arrow keys.", friendly: "Caret: moving your finger presses the arrow keys, to move through text." },
  "pad.explain.Drag": { technical: "Drag: the device's tap gesture latches a button until the next tap.", friendly: "Drag: tap to grab, move to drag, tap again to let go." },
  "pad.explain.Press": { technical: "Press: a button is held while a finger is on the pad.", friendly: "Press: a button is held while your finger is on the pad, so every stroke drags." },
  "pad.explain.Keypad": { technical: "Keypad: motion past a threshold emits one key per direction; a tap emits another.", friendly: "Keypad: moving your finger presses the keys you choose, one for each direction; a tap can press one more." },
  "pad.explain.CursorRemap": { technical: "CursorRemap: cursor motion; the primary button sends another button.", friendly: "Remapped tap: the pointer moves as usual; a tap sends the button you choose." },
  // The word inside the pad on the canvas, under its icon (GLIDE's Move, Scroll). Scroll and Drag are RMK's word in both voices.
  "pad.word.Cursor": { technical: "Cursor", friendly: "Pointer" },
  "pad.word.Sniper": { technical: "Sniper", friendly: "Precise" },
  "pad.word.Caret": { technical: "Caret", friendly: "Arrows" },
  "pad.word.Press": { technical: "Press", friendly: "Hold-drag" },
  "pad.word.Keypad": { technical: "Keypad", friendly: "Keys" },
  "pad.word.CursorRemap": { technical: "Remap", friendly: "Pointer" },
  // Short summaries, on the canvas and in the title.
  "pad.summary.Cursor": { technical: "Cursor mode", friendly: "Moves the pointer" },
  "pad.summary.Scroll": { technical: "Scroll mode", friendly: "Scrolls" },
  "pad.summary.Sniper": { technical: "Sniper mode", friendly: "Precise pointer" },
  "pad.summary.Caret": { technical: "Caret mode", friendly: "Arrow keys" },
  "pad.summary.Drag": { technical: "Drag mode", friendly: "Tap to drag" },
  "pad.summary.Press": { technical: "Press mode", friendly: "Drags while touched" },
  "pad.summary.Keypad": { technical: "Keypad mode", friendly: "Presses keys" },
  "pad.summary.CursorRemap": { technical: "CursorRemap mode", friendly: "Pointer, own tap" },
  // Speed: GLIDE's seven steps are named in ui/pointing/SpeedField.tsx (plain words used elsewhere too).
  "pad.slower": { technical: "Slower", friendly: "Slower" },
  "pad.faster": { technical: "Faster", friendly: "Faster" },
  "pad.speedAbout": { technical: "About {speed}", friendly: "About {speed}" },
  "pad.speedOff": { technical: "Every axis off", friendly: "Does not move" },
  "pad.exact": { technical: "Exact values…", friendly: "Exact numbers…" },
  "pad.exactHide": { technical: "Hide exact values", friendly: "Hide exact numbers" },
  "pad.num.multiplier": { technical: "{axis} multiplier", friendly: "{axis}: times" },
  "pad.num.divisor": { technical: "{axis} divisor", friendly: "{axis}: divided by" },
  "pad.num.threshold": { technical: "{axis} threshold", friendly: "{axis}: motion per key" },
  "pad.axis.x": { technical: "X axis", friendly: "Left–right" },
  "pad.axis.y": { technical: "Y axis", friendly: "Up–down" },
  "pad.axis.both": { technical: "Both axes", friendly: "Both ways" },
  "pad.axis.wheel": { technical: "Wheel", friendly: "Up–down scrolling" },
  "pad.axis.pan": { technical: "Pan", friendly: "Sideways scrolling" },
  // Direction, as GLIDE's buttons.
  "pad.direction": { technical: "Direction", friendly: "Direction" },
  "pad.flipX": { technical: "Invert X", friendly: "Flip horizontal" },
  "pad.flipY": { technical: "Invert Y", friendly: "Flip vertical" },
  "pad.directions": { technical: "Axes", friendly: "Directions that press keys" },
  // Keys, for Caret and Keypad.
  "pad.keys": { technical: "Keycodes", friendly: "Keys it presses" },
  "pad.key.keycode_up": { technical: "Up motion", friendly: "Moving up" },
  "pad.key.keycode_down": { technical: "Down motion", friendly: "Moving down" },
  "pad.key.keycode_left": { technical: "Left motion", friendly: "Moving left" },
  "pad.key.keycode_right": { technical: "Right motion", friendly: "Moving right" },
  "pad.key.keycode_tap": { technical: "Primary tap", friendly: "A tap" },
  "pad.key.nothing": { technical: "No key", friendly: "Nothing" },
  // Buttons, by name.
  "pad.button.Drag": { technical: "Latched button", friendly: "Button held while dragging" },
  "pad.button.Press": { technical: "Held button", friendly: "Button held while touched" },
  "pad.button.CursorRemap": { technical: "Primary button sends", friendly: "A tap sends" },
  "pad.button.left": { technical: "Left button", friendly: "Left click" },
  "pad.button.right": { technical: "Right button", friendly: "Right click" },
  "pad.button.middle": { technical: "Middle button", friendly: "Middle click" },
  "pad.button.back": { technical: "Button 4", friendly: "Back button" },
  "pad.button.forward": { technical: "Button 5", friendly: "Forward button" },
  "pad.buttonSub.middle": { technical: "bit 2", friendly: "the wheel" },
  "pad.buttonSub.back": { technical: "bit 3, back", friendly: "thumb button 4" },
  "pad.buttonSub.forward": { technical: "bit 4, forward", friendly: "thumb button 5" },
  "pad.mouseHint": { technical: "Click a button on the mouse", friendly: "Click a part of the mouse" },
  "pad.thumbNote": {
    technical: "Buttons 4 and 5 are the HID report's fourth and fifth bits; browsers use them for back and forward.",
    friendly: "Back and Forward are the thumb buttons on the side of most mice. Where they sit differs per mouse; in a browser they usually go back and forward a page.",
  },
  "pad.button.none": { technical: "No button", friendly: "Nothing" },
  "pad.button.other": { technical: "Another mask, kept as it is", friendly: "Another button, kept as it is" },
  // Settings the window does not show.
  "pad.hiddenOne": {
    technical: "This mode also has 1 setting not shown here; it is kept exactly as it is.",
    friendly: "This setup also has 1 advanced setting not shown here; it is kept exactly as it is.",
  },
  "pad.hiddenMany": {
    technical: "This mode also has {count} settings not shown here; they are kept exactly as they are.",
    friendly: "This setup also has {count} advanced settings not shown here; they are kept exactly as they are.",
  },
  // When the keyboard's settings could not be read, or it has none.
  "pad.readFailed": { technical: "Could not read this keyboard's pointing configuration: {error}", friendly: "Could not read this keyboard's touchpad settings: {error}" },
  "pad.retry": { technical: "Retry read", friendly: "Read again" },
  "pad.notSetUp": { technical: "Device {id} is not in the pointing configuration.", friendly: "This touchpad has no settings yet: it works as the keyboard's firmware sets it up." },
  "pad.setUp": { technical: "Add device {id}", friendly: "Set it up here" },
  "pad.noConfig": {
    technical: "This firmware does not expose runtime pointing configuration, so this trackpad cannot be edited here.",
    friendly: "This keyboard does not let its touchpads be set up from here.",
  },
} as const satisfies Record<string, Term>;
