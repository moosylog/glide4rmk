// The words the app uses for its own parts, in two voices: technical (the RMK
// and Rynk terms) and friendly (plain descriptions of what the thing does).
// One table drives both, so no screen hard-codes either, and the choice is a
// browser-local preference.
//
// Technical is today's wording and the default. The friendly names are
// proposals, meant to be edited here and nowhere else.
//
// Two layers decide the voice, as GLIDE's Terminology does (ADR 0040): Settings
// saves the default, and a Friendly | RMK pill on a screen (WordingPill.tsx)
// changes it for every screen while this keyboard or file is open, never saved.
// Saving a default in Settings ends the pill's choice.

import { useSyncExternalStore } from "react";
import { SETTING_KEYS, createSetting } from "./settings";
import { createWorkbenchStore } from "./workbench-store";
import { LIGHTING_TERMS } from "./terms-lighting";
import { CHECK_TERMS } from "./terms-check";
import { CONNECT_TERMS } from "./terms-connect";
import { DEVICE_TERMS } from "./terms-device";
import { KEYMAP_TERMS } from "./terms-keymap";
import { POINTING_TERMS } from "./terms-pointing";
import { BEHAVIOR_TERMS } from "./terms-behaviors";
import { TIMING_TERMS } from "./terms-timing";
import { WANT_TERMS } from "./terms-want";
import { ROOM_TERMS } from "./terms-room";
import { PROPERTIES_TERMS } from "./terms-properties";
import { KEYBOARD_TERMS } from "./terms-keyboard";

export type Wording = "technical" | "friendly";

export const DEFAULT_WORDING: Wording = "friendly";

/** The two voices, as Settings and the pill name them. */
export const WORDING_CHOICES: ReadonlyArray<{ value: Wording; label: string; title: string }> = [
  { value: "friendly", label: "Friendly", title: "Plain words, like Tap patterns" },
  { value: "technical", label: "RMK", title: "RMK's and Rynk's own terms, like Morse" },
];

export interface Term {
  technical: string;
  friendly: string;
}

// Area names sit in the narrow rail, so they stay short in both voices.
export const TERMS = {
  ...LIGHTING_TERMS,
  ...CHECK_TERMS,
  ...CONNECT_TERMS,
  ...DEVICE_TERMS,
  ...KEYMAP_TERMS,
  ...POINTING_TERMS,
  ...TIMING_TERMS,
  ...BEHAVIOR_TERMS,
  ...WANT_TERMS,
  ...ROOM_TERMS,
  ...PROPERTIES_TERMS,
  ...KEYBOARD_TERMS,
  // Windows the top bar opens, named the same wherever they are pointed to.
  "flows.title": { technical: "Flows Automations", friendly: "Flows Automations" },
  "properties.title": { technical: "Properties", friendly: "Properties" },
  "area.layout": { technical: "Keymap", friendly: "Layout" },
  "area.behaviors": { technical: "Behaviors", friendly: "Behaviors" },
  "area.device": { technical: "Device", friendly: "Keyboard" },
  "section.keymap": { technical: "Keymap", friendly: "Keys" },
  "section.combos": { technical: "Combos", friendly: "Combos" },
  "section.morse": { technical: "Morse", friendly: "Tap patterns" },
  "section.macros": { technical: "Macros", friendly: "Macros" },
  "section.forks": { technical: "Forks", friendly: "Modifier Swap" },
  "section.profiles": { technical: "Profiles", friendly: "Tap timing" },
  "section.transforms": { technical: "Transforms", friendly: "Quick changes" },
  "section.usage": { technical: "All your behaviors", friendly: "All your behaviors" },
  "section.live": { technical: "Live", friendly: "Live view" },
  // One of a library kind: "New tap pattern", "Fork 3".
  "kind.macro": { technical: "Macro", friendly: "Macro" },
  "kind.morse": { technical: "Morse", friendly: "Tap pattern" },
  "kind.fork": { technical: "Fork", friendly: "Modifier Swap" },
  "kind.profile": { technical: "Profile", friendly: "Tap timing" },
  // The timing a tap-hold follows when it names no profile (RMK's profile 255), and its keys that make a hold.
  "profile.default": { technical: "Default profile", friendly: "Keyboard default" },
  "profile.defaultSub": { technical: "Tap-holds without a profile, and profiles without keys", friendly: "For tap-holds without a timing of their own" },
  // When changes reach the keyboard (ADR 0010): the app's own words, the same in both voices.
  "send.draft": { technical: "Draft", friendly: "Draft" },
  "send.live": { technical: "Live", friendly: "Live" },
  // The keyboard a layout is for (Properties → Details).
  "layout.keyboard": { technical: "Keyboard", friendly: "Keyboard" },
  // The key picker: its tabs that are not one word in both voices (ActionEditor), and its group of keys that control the keyboard.
  "editor.dragToSwap": { technical: "Drag a card onto another to swap what they send.", friendly: "Drag a card onto another to swap them." },
  "editor.actions": { technical: "Actions", friendly: "Actions" },
  "editor.nameFor": { technical: "Your name for this {kind}", friendly: "Your name for this {kind}" },
  "editor.swapGrip": { technical: "Drag onto another card to swap (Alt + ↑/↓)", friendly: "Drag onto another card to swap what they do (Alt + ↑/↓)" },
  "pick.modsOnKey": { technical: "Click a modifier to add or remove it on the current key.", friendly: "Click a modifier to add or remove it on the current key." },
  "pick.buildBehavior": { technical: "A behavior you made is missing? Build it in the Behavior Library first.", friendly: "Don't see a behavior you made? Build it in the Behavior Library first." },
  "pick.toggleChip": { technical: "Toggle", friendly: "Toggle" },
  "pick.keys": { technical: "Keys", friendly: "Keys" },
  "pick.mods": { technical: "Mods", friendly: "Modifiers" },
  "keys.device": { technical: "Device", friendly: "Keyboard" },
  // The key picker's other tabs: RMK's groups, and plain ones.
  "pick.behavior": { technical: "Transparent or none", friendly: "Empty" },
  "pick.system": { technical: "System", friendly: "Keyboard" },
  "pick.lighting": { technical: "RGB", friendly: "Light keys" },
  // Lighting being edited (rules, background, lights on or off, effects): in the draft until Send.
  "rules.notSent": { technical: "not sent", friendly: "waits for Send" },
  "lighting.revert": { technical: "Revert", friendly: "Undo these changes" },
  // The start screen: a new layout file for a board, and the files it opens. {boards}: their names.
  "connect.newLayout": { technical: "New {board} layout", friendly: "New {board} layout" },
  "connect.files": { technical: "{boards} TOML or MoErgo JSON files.", friendly: "Layout files for {boards}: TOML or MoErgo JSON." },
  // A conditional lighting rule's cell: the LED in RMK's words, the key in plain ones.
  "lighting.ruleKey": { technical: "LED", friendly: "Key" },
  // Tap timing (a tap pattern's own, a profile's): RMK's words, and plain ones.
  "timing.mode": { technical: "Mode", friendly: "When a hold wins" },
  "timing.more": { technical: "More settings", friendly: "More settings" },
  "timing.hold": { technical: "Hold timeout", friendly: "Hold after" },
  "timing.gap": { technical: "Gap timeout", friendly: "Next tap within" },
  "timing.unilateral": { technical: "Unilateral tap", friendly: "Same hand types the tap" },
  "timing.flow": { technical: "Flow tap", friendly: "Fast typing types the tap" },
  "timing.idle": { technical: "Flow-tap prior idle", friendly: "Typing pause before a hold" },
  "timing.quickTap": { technical: "Quick-tap timeout", friendly: "Tap again to repeat within" },
  "timing.oppositeHold": { technical: "Hold only for opposite hand", friendly: "Hold only with the other hand" },
  "timing.retro":{ technical: "Retro tap", friendly: "Tap when released alone" },
  "timing.release": { technical: "Hold trigger on release", friendly: "Decide on release" },
  "morse.timing": { technical: "Timing", friendly: "Timing" },
  // A profile's keys that can make it a hold (RMK's positional hold triggers), GLIDE's words in the friendly voice.
  "holdKeys.title": { technical: "Hold-trigger keys", friendly: "Which keys can make it a hold" },
  "holdKeys.hint": { technical: "Click keys to list them as positional hold triggers.", friendly: "Click keys to allow only those (for example the other hand)." },
  "holdKeys.every": { technical: "None listed: any key triggers a hold", friendly: "None selected: every key" },
  "holdKeys.inherit": { technical: "None listed: the board default's {count}", friendly: "None selected: the board default's {count}" },
  "holdKeys.some": { technical: "{count} listed", friendly: "Only {count}" },
  "holdKeys.room": { technical: "{used} of {capacity} entries used by all profiles", friendly: "{used} of {capacity} keys used by all your tap timings" },
  "holdKeys.otherHand": { technical: "Opposite hand ({hand})", friendly: "The other hand ({hand})" },
  "holdKeys.hand": { technical: "{hand} hand", friendly: "{hand} hand" },
  "holdKeys.clear": { technical: "Clear list", friendly: "Clear keys" },
  "holdKeys.unsupported": { technical: "This firmware has no positional hold triggers.", friendly: "This keyboard cannot choose which keys make a hold." },
  "holdKeys.unsupportedShort": { technical: "Not in this firmware", friendly: "Not on this keyboard" },
  // What a key is bound to, in the key editor's behavior line.
  "behavior.tapHold": { technical: "Tap-hold", friendly: "Tap or hold" },
  "behavior.layerModTap": { technical: "Layer-mod-tap", friendly: "Layer and modifier on hold" },
  // Row menus in the lists (layers, combos, behaviors). Delete stays a plain word: it is also a key's name.
  "menu.rename": { technical: "Rename", friendly: "Rename" },
  // A macro step tab (homonym of lightTiming.step).
  "macro.step": { technical: "Step", friendly: "Step" },
  // A slot or output with nothing in it yet.
  "action.none": { technical: "nothing yet", friendly: "nothing yet" },
  // How a key switches a layer (ui/keymap/layer-kinds.ts): RMK's names, and GLIDE's words.
  "layerKind.LayerOn": { technical: "Momentary (MO)", friendly: "While held" },
  "layerKind.LayerOn.hint": { technical: "LayerOn: the layer is active while the key is held", friendly: "The layer is on while the key is held" },
  "layerKind.HoldTap": { technical: "Layer-tap (LT)", friendly: "Hold layer, tap key" },
  "layerKind.HoldTap.hint": { technical: "TapHold with LayerOn on hold: pick the tap next", friendly: "Held: the layer. Tapped: a key you pick next" },
  "layerKind.OneShotLayer": { technical: "One-shot (OSL)", friendly: "Next key only" },
  "layerKind.OneShotLayer.hint": { technical: "OneShotLayer: active for the next key press", friendly: "The layer is on for the next key press" },
  "layerKind.LayerToggle": { technical: "Toggle (TG)", friendly: "Toggle" },
  "layerKind.LayerToggle.hint": { technical: "LayerToggle: each press turns the layer on or off", friendly: "Each press turns the layer on or off" },
  "layerKind.LayerToggleOnly": { technical: "To layer (TO)", friendly: "Switch to" },
  "layerKind.LayerToggleOnly.hint": { technical: "LayerToggleOnly: this layer on, every other off", friendly: "Turns the layer on and every other off" },
  "layerKind.how": { technical: "Layer action", friendly: "How it switches" },
  // Open with a layout open and no keyboard (ui/shared/transfer-actions.ts, ADR 0047).
  "file.openAsk": { technical: "Open {name}?", friendly: "Open {name}?" },
  "file.openReplaces": {
    technical: "It takes the place of {name}. Changes since you opened it are lost unless you saved them.",
    friendly: "It takes the place of {name}. Changes since you opened it are lost unless you saved them.",
  },
  "file.openConfirm": { technical: "Open the file", friendly: "Open the file" },
  // Close with changes that are not in a saved file (ui/shared/transfer-actions.ts).
  "file.closeAsk": { technical: "Close without saving?", friendly: "Close without saving?" },
  "file.closeBody": {
    technical: "Your changes to {name} are not saved and will be lost. To keep them, go back and press Save.",
    friendly: "Your changes to {name} are not saved and will be lost. To keep them, go back and press Save.",
  },
  "file.closeConfirm": { technical: "Close without saving", friendly: "Close without saving" },
  "review.discardAll": { technical: "Discard all", friendly: "Discard all" },
  "button.keepEditing": { technical: "Keep editing", friendly: "Keep editing" },
  "file.couldNotOpen": { technical: "Could not open {name}", friendly: "Could not open {name}" },
  // Opening or importing a layout from a public link (GitHub, Gist, or direct URL).
  "urlImport.openButton": { technical: "Open from link…", friendly: "Open from link…" },
  "urlImport.fromFile": { technical: "From a file…", friendly: "From a file…" },
  "urlImport.fromLink": { technical: "From GitHub or a link…", friendly: "From GitHub or a link…" },
  "urlImport.fromLinkHint": {
    technical: "Public GitHub, Gist, or direct .toml / .json URL",
    friendly: "Paste a public GitHub, Gist, or layout file link",
  },
  "urlImport.moreOpen": { technical: "More ways to open", friendly: "More ways to open" },
  "urlImport.moreImport": { technical: "More ways to import", friendly: "More ways to import" },
  "urlImport.titleOpen": { technical: "Open layout from a link", friendly: "Open a layout from a link" },
  "urlImport.titleImport": { technical: "Import layout from a link", friendly: "Import a layout from a link" },
  "urlImport.description": {
    technical: "Paste a public GitHub file, GitHub Gist, or direct .toml or .json URL.",
    friendly: "Paste a link to a public layout file on GitHub, Gist, or the web (.toml or .json).",
  },
  "urlImport.label": { technical: "Layout URL", friendly: "Layout link" },
  "urlImport.placeholder": {
    technical: "https://github.com/owner/repo/blob/main/layout.toml",
    friendly: "https://github.com/owner/repo/blob/main/layout.toml",
  },
  "urlImport.submitOpen": { technical: "Open layout", friendly: "Open layout" },
  "urlImport.submitImport": { technical: "Import layout", friendly: "Import layout" },
  "urlImport.downloading": { technical: "Downloading…", friendly: "Downloading…" },
  "urlImport.emptyReason": {
    technical: "Paste a link to a .toml or .json layout file",
    friendly: "Paste a link to a .toml or .json layout file",
  },
  // The crash screen: an error while drawing the page (ui/CrashScreen.tsx, as GLIDE's).
  "crash.title": { technical: "Something went wrong", friendly: "Something went wrong" },
  "crash.kept": {
    technical: "GLIDE4RMK stopped on an error while rendering the page. Your layout as it was just before is kept: download it, reload the page and open it again.",
    friendly: "GLIDE4RMK ran into a problem and stopped. Your layout as it was just before is kept: download it, reload the page and open it again.",
  },
  "crash.nothingKept": {
    technical: "GLIDE4RMK stopped on an error while rendering the page. Reload the page to start again.",
    friendly: "GLIDE4RMK ran into a problem and stopped. Reload the page to start again.",
  },
  "crash.send": {
    technical: "Sending this text (error, stack and component stack) to the GLIDE4RMK maintainer helps fix it.",
    friendly: "Sending this text to the GLIDE4RMK maintainer helps fix it.",
  },
  "crash.copy": { technical: "Copy error", friendly: "Copy error" },
  "crash.download": { technical: "Download layout ({format})", friendly: "Download layout" },
  "crash.downloaded": { technical: "Downloaded {name}", friendly: "Downloaded {name}" },
  "crash.notDownloaded": { technical: "Could not download the layout: {reason}", friendly: "Could not download the layout: {reason}" },
  "crash.reload": { technical: "Reload", friendly: "Reload" },
  // A fork's parts: RMK's words, and plain ones.
  "fork.trigger": { technical: "Trigger", friendly: "Which key" },
  "fork.negative": { technical: "Negative output", friendly: "Normally" },
  "fork.positive": { technical: "Positive output", friendly: "Becomes" },
  "fork.match": { technical: "Match any", friendly: "While any of these" },
  "fork.suppress": { technical: "Match none", friendly: "Unless any of these" },
  "fork.keep": { technical: "Kept modifiers", friendly: "Keep held" },
  "fork.wholeBinding": { technical: "Now {binding}. A pick replaces it.", friendly: "Now {binding}. Pick something to replace it." },
  "fork.more": { technical: "Other conditions", friendly: "More conditions" },
  // The modifiers that switch it, and what happens to them (GLIDE's "used up" and "passed on").
  "fork.whichMods": { technical: "Which modifiers match", friendly: "Which modifiers switch it" },
  "fork.oneSided": { technical: "Left or right only", friendly: "Left or right only" },
  "fork.anyHeld": { technical: "Matches while any of these is held, left or right.", friendly: "It switches when any of these is held, left or right." },
  "fork.anyHeldSided": { technical: "Matches while any of these is held.", friendly: "It switches when any of these is held." },
  "fork.keepQuestion": { technical: "Keep the modifier held?", friendly: "Keep the modifier held?" },
  "fork.keepHint": {
    technical: "Not kept (usual): the computer gets only {becomes}. Kept: it gets the modifier too, like {held}+{becomes}.",
    friendly: "Used up (usual): the computer gets only {becomes}. Passed on: it gets the modifier too, like {held}+{becomes}.",
  },
  // The summary the editor opens on, and the card with the modifier held (GLIDE's "With Shift held").
  "fork.summary": { technical: "Negative {normal}, positive {becomes} while {held} matched", friendly: "Normally {normal}, with {held} {becomes}" },
  "fork.summaryNone": { technical: "No modifier matched yet", friendly: "Pick the modifier that changes it" },
  "fork.usedNone": { technical: "Trigger on no key", friendly: "On no key yet" },
  "fork.usedOne": { technical: "Trigger on 1 key", friendly: "Used on 1 key" },
  "fork.usedMany": { technical: "Trigger on {count} keys", friendly: "Used on {count} keys" },
  "behavior.description": { technical: "Description", friendly: "Description" },
  "fork.descriptionHint": { technical: "What does it do? e.g. Escape, or ~ with Shift", friendly: "What does it do? e.g. Escape, or ~ with Shift" },
  "fork.triggerHint": { technical: "Every key that sends this becomes this fork.", friendly: "It changes every key that sends this." },
  "fork.sendNormally": { technical: "Negative output", friendly: "Normally, send" },
  "fork.sendHeld": { technical: "Positive output, {held} matched", friendly: "With {held} held, send" },
  "fork.aModifier": { technical: "a modifier", friendly: "a modifier" },
  "fork.noModifier": { technical: "No modifier yet", friendly: "No modifier yet" },
  "fork.withHeldCard": { technical: "Positive output, {held} matched", friendly: "With {held} held" },
  "fork.heldGroup": { technical: "Kept modifiers", friendly: "What happens to the held key" },
  "fork.usedUp": { technical: "none kept", friendly: "used up" },
  "fork.passedOn": { technical: "modifiers kept", friendly: "passed on" },
  "fork.keepNote": {
    technical: "Kept modifiers stay held while the positive output is sent. Left off, the modifiers that matched are released first.",
    friendly: "Used up (usual): the computer gets only what the key becomes. Passed on: it gets the modifier too, like Shift+A.",
  },
  // History, in the top bar.
  "history.covers": { technical: "Undo covers every change, in Draft and Live.", friendly: "Undo takes back any change, one at a time." },
  // Send under way (the connection chip, Review & send): the layer lights go in chunks, then the keyboard stores them all at once.
  "send.cellsLeft": { technical: "Sending scene cells… {left} of {total} left", friendly: "Sending key lights… {left} of {total} left" },
  // The connection chip, after lights were sent to a split keyboard: what its other half shows (state.device.otherHalf).
  "send.otherHalfBehind": { technical: "Other half: old lights", friendly: "Other half has old lights" },
  "send.otherHalfBehindWhy": {
    technical:
      "The other half shows the lights it had: the keyboard stored the new ones, but its replication did not pass them on. The half you are connected to shows them.",
    friendly:
      "The other half still shows its old lights: the keyboard saved the new ones, but did not pass them on to it. The half you are connected to shows them.",
  },
  "send.otherHalfUnlinked": { technical: "Other half not linked", friendly: "Other half not connected" },
  "send.otherHalfUnlinkedWhy": {
    technical: "The other half is not linked to this one, so it shows the lights it had. It gets the new ones when it links again.",
    friendly: "The other half is not connected to this one, so it still shows its old lights. It gets the new ones when it connects again.",
  },
  // An Apply button says where it writes: the keyboard at once, the draft until Send, or the layout file.
  "apply.keyboard": { technical: "Apply to the keyboard", friendly: "Apply to the keyboard" },
  "apply.draft": { technical: "Add to the draft", friendly: "Add to the draft" },
  "apply.layout": { technical: "Apply to the layout", friendly: "Apply to the layout" },
  "send.otherHalfCheck": { technical: "Check again", friendly: "Check again" },
  // A key's slots (key editor, hover card, Key details) and the parts of its report (ADR 0041).
  "slot.tap": { technical: "Tap action", friendly: "When tapped" },
  "slot.hold": { technical: "Hold action", friendly: "When held" },
  "slot.doubleTap": { technical: "Double-tap action", friendly: "When pressed twice" },
  "details.uses": { technical: "Uses", friendly: "Uses" },
  "details.reachedFrom": { technical: "Activated by", friendly: "Reached from" },
  "details.light": { technical: "RGB", friendly: "Key light" },
  "details.show": { technical: "Show details…", friendly: "Show details…" },
  "details.reachesLayers": { technical: "Activates layers", friendly: "Switches to layers" },
  "details.comboTriggers": { technical: "Combo triggers", friendly: "Keys pressed together" },
  "details.comboOutput": { technical: "Output action", friendly: "Does when pressed" },
  "details.comboLayers": { technical: "Active layers", friendly: "Active on" },
  "details.comboWindow": { technical: "Combo window", friendly: "Press within" },
  "details.macroOps": { technical: "Macro operations", friendly: "Macro steps" },
  "details.morseActions": { technical: "Pattern actions", friendly: "Tap actions" },
  // How a behavior is used (the library's rows, All your behaviors, ADR 0053). {count} is a number.
  // What an open editor says about how many keys use the entry (tap pattern, timing profile).
  "usage.onKeysNone": { technical: "On no key", friendly: "On no key yet" },
  "usage.onKeysOne": { technical: "On 1 key", friendly: "Used on 1 key" },
  "usage.onKeysMany": { technical: "On {count} keys", friendly: "Used on {count} keys" },
  "usage.times": { technical: "{count}×", friendly: "{count}×" },
  "usage.notUsed": { technical: "not used", friendly: "not used" },
  "usage.onlyUnused": { technical: "only unused use it", friendly: "used only by unused ones" },
  "usage.countNotUsed": { technical: "{count} not used", friendly: "{count} not used" },
  "usage.usedBy": { technical: "Used by", friendly: "Used by" },
  "usage.selectNotUsed": { technical: "Select all not used ({count})", friendly: "Select all not used ({count})" },
  "usage.deleteNotUsed": { technical: "Delete {count} not used", friendly: "Delete {count} not used" },
  // The key clipboard: the key menu, and what the canvas says after Ctrl or Command with C or V. {count} is two or more.
  "clip.copyOne": { technical: "Copy binding", friendly: "Copy this key" },
  "clip.copyMany": { technical: "Copy {count} bindings", friendly: "Copy these {count} keys" },
  "clip.pasteOne": { technical: "Paste binding", friendly: "Paste on this key" },
  "clip.pasteMany": { technical: "Paste {count} bindings", friendly: "Paste {count} keys here" },
  "clip.copied": { technical: "Copied {count} bindings from {layer}.", friendly: "Copied {count} keys from {layer}." },
  "clip.pasted": { technical: "Pasted {count} bindings on {layer}.", friendly: "Pasted {count} keys on {layer}." },
  // The clipboard bar over the canvas and its closed chip. {count} is two or more.
  "clip.one": { technical: "1 binding", friendly: "1 key" },
  "clip.many": { technical: "{count} bindings", friendly: "{count} keys" },
  "clip.chip": { technical: "Clipboard: {what}", friendly: "Clipboard: {what}" },
  "clip.uses": { technical: "+{count} behaviors", friendly: "with {count} behaviors they use" },
  "clip.usesOne": { technical: "+1 behavior", friendly: "with a behavior it uses" },
  "clip.barCopied": { technical: "✓ Copied", friendly: "✓ Copied" },
  "clip.barPasteOne": { technical: "Paste binding", friendly: "Paste the key" },
  "clip.barPasteMany": { technical: "Paste {count} bindings", friendly: "Paste {count} keys" },
  "clip.pasteWhereOne": { technical: "Select a key to paste on", friendly: "Select a key to paste on" },
  "clip.pasteWhere": {
    technical: "Select the key where the top-left copied binding goes",
    friendly: "Select the key where the top-left copied key goes",
  },
  "clip.otherBoard": {
    technical: "These bindings were copied on another keyboard and cannot be pasted here",
    friendly: "These keys were copied on another keyboard and cannot be pasted here",
  },
  "clip.clear": { technical: "Clear clipboard", friendly: "Clear clipboard" },
  "clip.close": { technical: "Close the clipboard bar", friendly: "Close the clipboard bar" },
  "clip.open": { technical: "Show the clipboard", friendly: "Show the clipboard" },
  // What else the Magic Clipboard holds, and where it pastes. {count} is two or more.
  "clip.layerOne": { technical: "1 layer", friendly: "1 layer" },
  "clip.layerMany": { technical: "{count} layers", friendly: "{count} layers" },
  "clip.comboOne": { technical: "1 combo", friendly: "1 combo" },
  "clip.comboMany": { technical: "{count} combos", friendly: "{count} combos" },
  "clip.behaviorOne": { technical: "1 behavior", friendly: "1 behavior" },
  "clip.behaviorMany": { technical: "{count} behaviors", friendly: "{count} behaviors" },
  "clip.pasteLayerOne": { technical: "Paste layer", friendly: "Paste layer" },
  "clip.pasteLayerMany": { technical: "Paste {count} layers", friendly: "Paste {count} layers" },
  "clip.pasteComboOne": { technical: "Paste combo", friendly: "Paste combo" },
  "clip.pasteComboMany": { technical: "Paste {count} combos", friendly: "Paste {count} combos" },
  "clip.pasteBehaviorOne": { technical: "Paste behavior", friendly: "Paste behavior" },
  "clip.pasteBehaviorMany": { technical: "Paste {count} behaviors", friendly: "Paste {count} behaviors" },
  "clip.copyLayer": { technical: "Copy layer", friendly: "Copy layer" },
  "clip.copyCombo": { technical: "Copy combo", friendly: "Copy combo" },
  "clip.copyBehavior": { technical: "Copy behavior", friendly: "Copy behavior" },
  "clip.noRoom": {
    technical: "This keyboard has {used} layers in use; adding {count} would go over its {max}. Delete a layer first, or copy fewer.",
    friendly: "This keyboard has {used} layers in use; adding {count} would go over its {max}. Delete a layer first, or copy fewer.",
  },
  "clip.copyChosen": { technical: "Copy selected", friendly: "Copy selected" },
  "clip.pastedWhat": { technical: "Pasted {what}.", friendly: "Pasted {what}." },
  "clip.copyPicked": { technical: "Copy {what}", friendly: "Copy {what}" },
  "clip.picked": { technical: "{what} selected", friendly: "{what} selected" },
  "clip.unpick": { technical: "Clear the selection", friendly: "Clear the selection" },
  "clip.names": { technical: "What is on the clipboard", friendly: "What is on the clipboard" },
  "clip.empty": { technical: "The clipboard is empty: copy something first", friendly: "The clipboard is empty: copy something first" },
  "clip.elsewhereOne": { technical: "The clipboard holds {what}: paste it {where}", friendly: "The clipboard holds {what}: paste it {where}" },
  "clip.elsewhereMany": { technical: "The clipboard holds {what}: paste them {where}", friendly: "The clipboard holds {what}: paste them {where}" },
  "clip.whereKeys": { technical: "with a key selected", friendly: "with a key selected" },
  "clip.whereLayers": { technical: "under the layer list", friendly: "under the layer list" },
  "clip.whereCombos": { technical: "in the combo list", friendly: "in the combo list" },
  "clip.whereBehaviors": { technical: "in the Behavior Library", friendly: "in the Behavior Library" },
  // Read-only code dock beside the canvas (ui/keymap/CodeDock.tsx).
  "codeDock.title": { technical: "TOML code", friendly: "Layout file" },
  "codeDock.toggle": { technical: "Show or hide the open layer's TOML code", friendly: "Show or hide the open layer's layout file" },
  "codeDock.close": { technical: "Close TOML code dock", friendly: "Close layout file dock" },
  "codeDock.resize": { technical: "Code dock width", friendly: "Layout file width" },
  "codeDock.readOnly": { technical: "Read-only", friendly: "Read-only" },
  "codeDock.copy": { technical: "Copy layer TOML", friendly: "Copy layer file text" },
  "codeDock.writing": { technical: "Preparing the layout file…", friendly: "Preparing the layout file…" },
  "codeDock.noFile": {
    technical: "This board has no layout file; showing Rynk notation for this layer.",
    friendly: "This keyboard has no layout file; showing raw key values for this layer.",
  },
  "codeDock.layerNotInFile": {
    technical: "This empty layer is omitted from the saved file; showing Rynk notation.",
    friendly: "This empty layer is left out of the saved file; showing raw key values.",
  },
  "codeDock.copied": { technical: "Layer TOML copied", friendly: "Layer file text copied" },
  "codeDock.copyFailed": {
    technical: "Could not copy the layer text: select it and copy it yourself.",
    friendly: "Could not copy the layer text: select it and copy it yourself.",
  },
} as const satisfies Record<string, Term>;

export type TermId = keyof typeof TERMS;

export function normalizeWording(value: unknown): Wording {
  return value === "friendly" || value === "technical" ? value : DEFAULT_WORDING;
}

/** Values for a term's `{placeholders}`. */
export type TermValues = Readonly<Record<string, string | number>>;

/** Lookup function returned by `useTerms()`. */
export type TermLookup = (id: TermId, values?: TermValues) => string;

/** A term in the given voice, its `{placeholders}` filled from `values`. */
export function termFor(id: TermId, wording: Wording, values?: TermValues): string {
  const text: string = TERMS[id][wording];
  return values ? text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole)) : text;
}

const wordingSetting = createSetting(SETTING_KEYS.wording, normalizeWording);
/** A pill's choice while this workbench is open; null: the saved default. */
const sessionWording = createWorkbenchStore<Wording | null>(null);

/** The voice screens speak in: a pill's choice, else the saved default. */
export function getWording(): Wording {
  return sessionWording.get() ?? wordingSetting.get();
}

/** The default saved in Settings. */
export function getSavedWording(): Wording {
  return wordingSetting.get();
}

function subscribeWording(listener: () => void): () => void {
  const saved = wordingSetting.subscribe(listener);
  const session = sessionWording.subscribe(listener);
  return () => {
    saved();
    session();
  };
}

/** Saves the default (Settings), which ends a pill's choice. */
export function setWording(wording: Wording): void {
  sessionWording.set(null);
  wordingSetting.set(wording);
}

/** A pill's choice: every screen follows it until the workbench ends or a default is saved. */
export function setSessionWording(wording: Wording): void {
  sessionWording.set(wording === wordingSetting.get() ? null : wording);
}

export function useWording(): Wording {
  return useSyncExternalStore(subscribeWording, getWording, getWording);
}

export function useSavedWording(): Wording {
  return useSyncExternalStore(subscribeWording, getSavedWording, getSavedWording);
}

/** The lookup screens use: `const term = useTerms(); term("mode.keymap")`,
 *  or with values: `term("lighting.setupsInFlows", { board: name })`. */
export function useTerms(): TermLookup {
  const wording = useWording();
  return (id, values) => termFor(id, wording, values);
}
