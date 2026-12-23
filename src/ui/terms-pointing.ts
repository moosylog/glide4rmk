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
  "pad.default": { technical: "Other layers", friendly: "Other layers" },
  "pad.defaultAll": { technical: "Every layer", friendly: "Every layer" },
  "pad.aboutLayers": { technical: "About layers", friendly: "About layers" },
  "pad.layersSay": { technical: "A layer is another set of keys you switch to. Add one to have this do something else while it is on.", friendly: "A layer is another set of keys you switch to. Add one to have this do something else while it is on." },
  "pad.addLayer": { technical: "+ Add layer…", friendly: "+ Add layer…" },
  "pad.removeLayer": { technical: "Use the default on {layer} again", friendly: "Use the default on {layer} again" },
  "pad.onLayerShort": { technical: "On {layer}", friendly: "On {layer}" },
  "pad.layerSummary": { technical: "On {layer}: {summary}", friendly: "On {layer}: {summary}" },
  "pad.noRoom": { technical: "No room for another layer setting", friendly: "No room for another layer setting" },
  // What the pad does.
  "pad.does": { technical: "What it does", friendly: "What it does" },
  // What each mode does: the name of its picture (PadDemo.tsx), in full on its (i).
  "pad.explain.Cursor": { technical: "Moving it moves the pointer.", friendly: "Moving it moves the pointer." },
  "pad.explain.Scroll": { technical: "Moving it scrolls the page, up and down and sideways.", friendly: "Moving it scrolls the page, up and down and sideways." },
  "pad.explain.Sniper": { technical: "The pointer moves slowly, for precise work.", friendly: "The pointer moves slowly, for precise work." },
  "pad.explain.Caret": { technical: "Moving it presses the arrow keys, to move through text.", friendly: "Moving it presses the arrow keys, to move through text." },
  "pad.explain.Drag": { technical: "Click to grab, move to drag, click again to let go.", friendly: "Click to grab, move to drag, click again to let go." },
  "pad.explain.Press": { technical: "A button stays held while you use it, so every movement drags.", friendly: "A button stays held while you use it, so every movement drags." },
  "pad.explain.Keypad": { technical: "Moving it presses the keys you choose, one for each direction; a tap can press one more.", friendly: "Moving it presses the keys you choose, one for each direction; a tap can press one more." },
  "pad.about": { technical: "About this mode", friendly: "About this mode" },
  // Drag's and Press's picture, in three steps.
  "pad.step.grab": { technical: "Click to grab", friendly: "Click to grab" },
  "pad.step.drag": { technical: "Move to drag", friendly: "Move to drag" },
  "pad.step.drop": { technical: "Click to drop", friendly: "Click to drop" },
  "pad.step.hold": { technical: "Press to hold", friendly: "Press to hold" },
  "pad.step.release": { technical: "Release to let go", friendly: "Release to let go" },
  // The word inside the pad on the canvas and on the mode's choice (GLIDE's Move, Scroll). Scroll and Drag are RMK's word in both voices.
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
  // A tap that is not a left click, in the summary, as GLIDE's "tap = right click".
  "pad.tapIs": { technical: "tap = {button}", friendly: "tap = {button}" },
  // Speed: GLIDE's seven steps are named in ui/pointing/SpeedField.tsx (plain words used elsewhere too).
  "pad.slower": { technical: "Slower", friendly: "Slower" },
  "pad.faster": { technical: "Faster", friendly: "Faster" },
  "pad.speedAbout": { technical: "About {speed}", friendly: "About {speed}" },
  "pad.speedOff": { technical: "Does not move", friendly: "Does not move" },
  "pad.speedKeys": {
    technical: "With follow_mouse_accel enabled in firmware, hold MouseAccel0 (¼×), MouseAccel1 (½×) or MouseAccel2 (2×) to scale cursor speed. The fastest held key wins.",
    friendly: "Hold a speed key (Pick Key → Mouse) for ¼×, ½× or 2× pointer speed; the fastest wins. Not every keyboard supports this.",
  },
  "pad.exact": { technical: "Exact numbers", friendly: "Exact numbers" },
  "pad.num.multiplier": { technical: "{axis} multiplier", friendly: "{axis}: times" },
  "pad.num.divisor": { technical: "{axis} divisor", friendly: "{axis}: divided by" },
  "pad.num.threshold": { technical: "{axis} threshold", friendly: "{axis}: motion per key" },
  "pad.axis.x": { technical: "Left–right", friendly: "Left–right" },
  "pad.axis.y": { technical: "Up–down", friendly: "Up–down" },
  "pad.axis.both": { technical: "Both ways", friendly: "Both ways" },
  "pad.axis.wheel": { technical: "Up–down scrolling", friendly: "Up–down scrolling" },
  "pad.axis.pan": { technical: "Sideways scrolling", friendly: "Sideways scrolling" },
  // Direction, said by what it does (as GLIDE's Reverse up–down, Reverse scroll direction), for the pointer, scrolling or keys.
  "pad.direction": { technical: "Reverse direction", friendly: "Reverse direction" },
  "pad.swapKeys": { technical: "Swap keys", friendly: "Swap keys" },
  "pad.aboutSpeedKeys": { technical: "About speed keys", friendly: "About speed keys" },
  "pad.flip.pointer.x": { technical: "Reverse left–right", friendly: "Reverse left–right" },
  "pad.flip.pointer.y": { technical: "Reverse up–down", friendly: "Reverse up–down" },
  "pad.flip.scroll.x": { technical: "Reverse sideways scrolling", friendly: "Reverse sideways scrolling" },
  "pad.flip.scroll.y": { technical: "Reverse scroll direction", friendly: "Reverse scroll direction" },
  "pad.flip.keys.x": { technical: "Swap the left and right keys", friendly: "Swap the left and right keys" },
  "pad.flip.keys.y": { technical: "Swap the up and down keys", friendly: "Swap the up and down keys" },
  // GLIDE's Reset to default and Swap with the other touchpad.
  "pad.reset": { technical: "Reset to Cursor", friendly: "Reset to pointer" },
  "pad.resetTitle": { technical: "Plain settings: move the pointer at normal speed. Undo brings the old ones back.", friendly: "Plain settings: move the pointer at normal speed. Undo brings the old ones back." },
  "pad.swap": { technical: "Swap with {other}", friendly: "Swap with {other}" },
  "pad.swapTitle": { technical: "Swap all settings between the two, for example to use the {other} as your main pointer", friendly: "Swap all settings between the two, for example to use the {other} as your main pointer" },
  "pad.activeDirections": { technical: "Active directions", friendly: "Active directions" },
  "pad.directions": { technical: "Directions that press keys", friendly: "Directions that press keys" },
  // Keys, for Caret and Keypad.
  "pad.keys": { technical: "Keys it presses", friendly: "Keys it presses" },
  "pad.key.keycode_up": { technical: "Moving up", friendly: "Moving up" },
  "pad.key.keycode_down": { technical: "Moving down", friendly: "Moving down" },
  "pad.key.keycode_left": { technical: "Moving left", friendly: "Moving left" },
  "pad.key.keycode_right": { technical: "Moving right", friendly: "Moving right" },
  "pad.key.keycode_tap": { technical: "A tap", friendly: "A tap" },
  "pad.key.nothing": { technical: "Nothing", friendly: "Nothing" },
  // When you tap the pad, for every mode (ui/pointing/TapField.tsx).
  "pad.tap": { technical: "Click or tap", friendly: "Click or tap" },
  "pad.tap.fixed": { technical: "RMK can change the tap's button only while the pad moves the pointer (Cursor).", friendly: "The keyboard can change what a tap clicks only while the pad moves the pointer (Pointer)." },
  "pad.tap.noRemap": { technical: "This firmware has no CursorRemap: a tap is the pad's own click, a left click.", friendly: "This keyboard cannot change what a tap clicks." },
  "pad.tap.nothing": { technical: "A tap does nothing", friendly: "A tap does nothing" },
  // Buttons, by name.
  "pad.tap.fixedShort": { technical: "Always a left click in this mode", friendly: "Always a left click in this mode" },
  "pad.tap.noRemapShort": { technical: "Always a left click on this firmware", friendly: "Always a left click on this keyboard" },
  "pad.aboutTap": { technical: "About the tap", friendly: "About the tap" },
  "pad.key.named": { technical: "{key}: {code}", friendly: "{key}: {code}" },
  "pad.button.Drag": { technical: "Held while dragging", friendly: "Held while dragging" },
  "pad.button.Press": { technical: "Held while touched", friendly: "Held while touched" },
  "pad.button.left": { technical: "Left click", friendly: "Left click" },
  "pad.button.right": { technical: "Right click", friendly: "Right click" },
  "pad.button.middle": { technical: "Middle click", friendly: "Middle click" },
  "pad.button.back": { technical: "Back button", friendly: "Back button" },
  "pad.button.forward": { technical: "Forward button", friendly: "Forward button" },
  "pad.thumbNote": { technical: "Back and Forward are the thumb buttons on the side of most mice; in a browser they go back and forward a page.", friendly: "Back and Forward are the thumb buttons on the side of most mice; in a browser they go back and forward a page." },
  "pad.button.none": { technical: "Nothing", friendly: "Nothing" },
  "pad.button.other": { technical: "Another button, kept as it is", friendly: "Another button, kept as it is" },
  // Settings the window does not show.
  "pad.hiddenOne": { technical: "1 advanced setting is kept as it is. Nothing to do.", friendly: "1 advanced setting is kept as it is. Nothing to do." },
  "pad.hiddenMany": { technical: "{count} advanced settings are kept as they are. Nothing to do.", friendly: "{count} advanced settings are kept as they are. Nothing to do." },
  // When the keyboard's settings could not be read, or it has none.
  "pad.readFailed": { technical: "Pointing configuration not read: check the connection, then read again. ({error})", friendly: "Nothing to show yet: check that the keyboard is connected, then read again. ({error})" },
  "pad.retry": { technical: "Read again", friendly: "Read again" },
  "pad.notSetUp": { technical: "No settings yet: it works as the firmware sets it up.", friendly: "No settings yet: it works as the keyboard sets it up." },
  "pad.setUp": { technical: "Set up", friendly: "Set up" },
  "pad.noConfig": { technical: "This firmware does not expose runtime pointing configuration, so this device cannot be set up here.", friendly: "This keyboard does not let this device be set up from here." },
} as const satisfies Record<string, Term>;
