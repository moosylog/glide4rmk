// The lighting words, in both voices (ADR 0006, 0068): the RGB tabs of Layout
// properties, the scene-cell budget and RGB Studio. Part of
// the one table in ./terms.ts, kept apart so each file stays short.

import type { Term } from "./terms";

export const LIGHTING_TERMS = {
  // The Lights panel's Status lights tab, on a board whose status setups are Flows (ADR 0035). {board} is its name.
  "lighting.setupsInFlows": {
    technical: "{board} status setups in Flows",
    friendly: "Status lights for your {board}, in Flows",
  },
  // The scene-cell budget (Layer lights, RGB Studio): every layer's per-key lights share one table.
  "lighting.budget": {
    technical: "{used} of {capacity} scene cells, all layers",
    friendly: "{used} of {capacity} key lights, all layers together",
  },
  "lighting.budgetWith": {
    technical: "{used} of {capacity} scene cells with this, all layers",
    friendly: "{used} of {capacity} key lights with this, all layers together",
  },
  // Over the budget, the consequence first. {layers}: "Base (80), Lower (36) and Magic (44)"; {over}: the cells to free.
  "lighting.budgetOver": {
    technical: "Too many for the keyboard: {used} of {capacity} scene cells, all layers. Used by {layers}: clear a layer's lights, or light fewer keys, to free {over}.",
    friendly: "Too many for the keyboard: {used} of {capacity} key lights, all layers together. Used by {layers}: clear a layer's lights, or light fewer keys, to free {over}.",
  },
  "lighting.budgetOverWith": {
    technical: "This doesn't fit: {used} of {capacity} scene cells with this, all layers. Used by {layers}: clear a layer's lights, or light fewer keys, to free {over}.",
    friendly: "This doesn't fit: {used} of {capacity} key lights with this, all layers together. Used by {layers}: clear a layer's lights, or light fewer keys, to free {over}.",
  },
  // Over the distinct-light style pool (SCENE_STYLE_CAP), consequence first.
  "lighting.budgetStylesOver": {
    technical: "Too many for the keyboard: {used} of {capacity} scene styles, all layers. Reuse colors or effects across keys, or clear a layer's lights, to free {over}.",
    friendly: "Too many for the keyboard: {used} of {capacity} different lights, all layers together. Reuse colors or effects across keys, or clear a layer's lights, to free {over}.",
  },
  "lighting.budgetStylesOverWith": {
    technical: "This doesn't fit: {used} of {capacity} scene styles with this, all layers. Reuse colors or effects across keys, or clear a layer's lights, to free {over}.",
    friendly: "This doesn't fit: {used} of {capacity} different lights with this, all layers together. Reuse colors or effects across keys, or clear a layer's lights, to free {over}.",
  },
  // Colors, from 80% of either limit.
  "lighting.nearCells": {
    technical: "Almost full: {used} of {capacity} scene cells are used, all layers together.",
    friendly: "Almost full: {used} of {capacity} key lights are used, all layers together.",
  },
  "lighting.nearStyles": {
    technical: "Almost full: {used} of {capacity} scene styles are used.",
    friendly: "Almost full: {used} of {capacity} different colors and effects are used.",
  },
  // Paste style in the key menu: only the copied keys' lights, not what they do.
  "clip.pasteStyleOne": { technical: "Paste style (scene cell)", friendly: "Paste its light only" },
  "clip.pasteStyleMany": { technical: "Paste style of {count} keys (scene cells)", friendly: "Paste the lights of {count} keys only" },
  "clip.styleNoLights": { technical: "Copied without scene cells", friendly: "Copied without their lights" },
  "clip.pastedStyleOne": {
    technical: "Pasted the scene cell on {layer}; the binding is unchanged.",
    friendly: "Pasted the key's light on {layer}; what it does is unchanged.",
  },
  "clip.pastedStyleMany": {
    technical: "Pasted {count} scene cells on {layer}; the bindings are unchanged.",
    friendly: "Pasted the lights of {count} keys on {layer}; what they do is unchanged.",
  },
  "send.storing": {
    technical: "The keyboard is storing {total} scene cells…",
    friendly: "The keyboard is saving {total} key lights…",
  },
  // What lights the keys, and what the keyboard holds (ADR 0068).
  "rgb.status": { technical: "Lighting rules", friendly: "Status lights" },
  "rgb.layers": { technical: "Layer scenes", friendly: "Layer colors" },
  "rgb.compiled": { technical: "{count} compiled, read-only", friendly: "{count} built in, always there" },
  "rgb.pool": { technical: "{used} of {capacity} scene styles", friendly: "{used} of {capacity} different lights" },
  // Each layer's own key lights (ADR 0068).
  "rgb.layerCount": { technical: "{count} scene cells", friendly: "{count} keys lit" },
  "rgb.copyLights": { technical: "Copy scene cells to…", friendly: "Copy lights to…" },
  "rgb.clearLights": { technical: "Clear scene cells…", friendly: "Clear lights…" },
  "rgb.unusedLayer": {
    technical: "{layer} is not in the layer list and still holds {count} scene cells.",
    friendly: "{layer} is not in your layer list, but still has {count} lit keys.",
  },
  "rgb.copyToHeading": { technical: "Copy {layer}'s scene cells to", friendly: "Copy {layer}'s lights to" },
  "rgb.clearLayerAsk": { technical: "Clear {layer}'s scene cells?", friendly: "Clear {layer}'s lights?" },
  "rgb.clearLayerBody": {
    technical: "{count} scene cells go; rules stay. Undo brings them back.",
    friendly: "{count} keys lose their light; status lights stay. Undo brings them back.",
  },
  "rgb.copyAsk": { technical: "Replace {to}'s scene cells?", friendly: "Replace {to}'s lights?" },
  "rgb.copyBody": {
    technical: "{to}'s {count} scene cells are replaced by {from}'s; its rules stay. Undo brings them back.",
    friendly: "The {count} lit keys on {to} get {from}'s lights instead; status lights stay. Undo brings them back.",
  },
  "rgb.copied": { technical: "{from}'s scene cells copied to {to} {where}", friendly: "{from}'s lights copied to {to} {where}" },
  "rgb.layerSettings": { technical: "Scene settings", friendly: "How layers light" },
  // Status lights (ADR 0068): the rules, the setups in Flows, what the firmware lights on its own.
  "rgb.statusRules": { technical: "Conditional rules", friendly: "Status light rules" },
  "rgb.statusRulesLine": {
    technical: "Stored on the keyboard · {rules}/{capacity} rules · applied top to bottom, later rules win shared keys and override the compiled rules.",
    friendly: "{rules} of {capacity}, saved on the keyboard. Lower in the list wins a key two of them share, and wins over the built-in ones.",
  },
  "rgb.builtIn": { technical: "Compiled rules", friendly: "Built-in lights" },
  "rgb.builtInLine": {
    technical: "Read-only from keyboard.toml · {total} cells · {active} active in this preview",
    friendly: "Built into the keyboard's firmware, so they can't be changed here: {total} key lights, {active} showing now.",
  },
  "rgb.builtInGroups": { technical: "Show {count} rule groups", friendly: "Show the {count} kinds" },
  // The effects across the keyboard and the background under them (ADR 0068).
  "rgb.overlayNamed": { technical: "Second effect: {effect}", friendly: "Second effect: {effect}" },
  "rgb.overlayLine": { technical: "Plays on top of the first.", friendly: "Plays on top of the first." },
  // The effect picker's groups and notes (model/lighting/effect-kinds.ts).
  "rgb.kind.moving": { technical: "Continuous effects", friendly: "Continuous effects" },
  "rgb.kind.typing": { technical: "Effects on key press", friendly: "Effects on key press" },
  "rgb.kind.other": { technical: "Other effects", friendly: "Other effects" },
  "rgb.hides": { technical: "{second} can hide most of {first}.", friendly: "{second} can hide most of {first}." },
  "rgb.customMissing": { technical: "Custom is not in this keyboard's firmware.", friendly: "Custom is not in this keyboard's firmware." },
  "rgb.openRgbStudio": { technical: "Open RGB Studio", friendly: "Open RGB Studio" },
  "rgb.studioRuns": {
    technical: "Custom runs the effect program RGB Studio loaded ({bytes} bytes).",
    friendly: "The effect from RGB Studio is running on the keyboard.",
  },
  "rgb.studioEmpty": { technical: "Custom: nothing uploaded yet.", friendly: "Custom: nothing uploaded yet." },
  "rgb.studioWaits": {
    technical: "Custom will run the effect program RGB Studio put in the draft ({bytes} bytes): press Send.",
    friendly: "The effect from RGB Studio runs once you press Send.",
  },
  "rgb.openStudio": { technical: "Show in RGB Studio (experimental)", friendly: "Show in RGB Studio (experimental)" },
  // The lights' names (ADR 0068): the key editor's tab, Review & send and Undo.
  "keys.more": { technical: "and {count} more selected", friendly: "and {count} more selected" },
  "rgb.controls": { technical: "RGB settings", friendly: "Lights and effects" },
  "rgb.layersOn": { technical: "Layer scenes on {layer}", friendly: "Layer colors on {layer}" },
  // "Why is this key lit?" in the Lights panel's Key tab (ADR 0068): what lights the selected key, top first.
  "rgb.why": { technical: "Light sources on this LED", friendly: "Why is this key lit?" },
  "rgb.whyHelp": {
    technical: "Top first; each covers those below. Rules light only while their conditions hold.",
    friendly: "The top one shows and covers those below. Status lights show only while what they show is on.",
  },
  "rgb.whyNone": { technical: "No source lights this LED.", friendly: "Nothing lights this key: it stays dark." },
  "rgb.keyStatusLine": { technical: "{count} rules on this LED", friendly: "Shows the keyboard's state when it applies" },
  "rgb.builtInStatus": { technical: "Compiled rules", friendly: "Built-in status lights" },
  "rgb.builtInLayer": { technical: "Compiled scene", friendly: "Built-in light" },
  "rgb.keyLayerLine": { technical: "On {layer}", friendly: "On {layer}" },
  "rgb.keyBuiltInLine": { technical: "On {layer}, read-only", friendly: "On {layer}, always there" },
  "rgb.keyCleared": { technical: "{what} removed from this key {where}", friendly: "{what} removed from this key {where}" },
  // Where a change from the Overview went, after "{what} cleared " or "{what} turned off ".
  "rgb.cleared": { technical: "{what} cleared {where}", friendly: "{what} cleared {where}" },
  "rgb.turnedOff": { technical: "{what} turned off {where}", friendly: "{what} turned off {where}" },
  "rgb.onKeyboard": { technical: "on the keyboard", friendly: "on the keyboard" },
  "rgb.inDraft": { technical: "in the draft: press Send", friendly: "in the draft: press Send" },
  "rgb.inFile": { technical: "in the layout", friendly: "in the layout" },
  // RGB Studio (Layout properties, ADR 0050): an effect run as the firmware's effect program, or fitted to a layer's key lights.
  // Custom RGB from RGB Studio is marked Experimental wherever a person meets it.
  "studio.experimental": { technical: "Experimental", friendly: "Experimental" },
  "studio.experimentalName": { technical: "{name} (experimental)", friendly: "{name} (experimental)" },
  "studio.expect": {
    technical: "Experimental: an effect may look different from RGB Studio or be refused; without the Custom effect it can only breathe or stay still.",
    friendly: "Experimental: your effect may look different here than in RGB Studio, or not work at all; on some keyboards it can only breathe or stay still.",
  },
  "studio.remove": { technical: "Remove effect program", friendly: "Remove my effect" },
  "studio.removed": { technical: "The effect program is removed. {effect} runs instead; Undo brings it back.", friendly: "Your effect is removed. {effect} plays instead; Undo brings it back." },
  "studio.removedQuiet": { technical: "The effect program is removed. Undo brings it back.", friendly: "Your effect is removed. Undo brings it back." },
  "studio.removedDraft": { technical: "Removed in the draft: press Send. Undo brings it back.", friendly: "Removed in the draft: press Send. Undo brings it back." },
  "studio.clearLayer": { technical: "Remove from {layer}…", friendly: "Remove from {layer}…" },
  "studio.program": { technical: "Effect program", friendly: "Run on keyboard" },
  "studio.moving": { technical: "Breathe cells", friendly: "Moving" },
  "studio.still": { technical: "Solid cells", friendly: "Still frame" },
  "studio.lit": { technical: "{count} scene cells", friendly: "{count} keys lit" },
  "studio.replaces": {
    technical: "Replaces {layer}'s scene cells and status lights. LEDs the effect leaves dark show the effects and layers below.",
    friendly: "Replaces {layer}'s own key lights. Keys the effect leaves dark show the effects and layers below.",
  },
  // After Put: what changed, consequence first; {replaced} is "" or studio.putReplaced.
  "studio.put": {
    technical: "Put {count} scene cells on {layer}{replaced}: {effect} is on the keyboard",
    friendly: "Put {count} lights on {layer}{replaced}: {effect} is on the keyboard",
  },
  "studio.putDraft": {
    technical: "Put {count} scene cells on {layer}{replaced} in the draft: press Send",
    friendly: "Put {count} lights on {layer}{replaced} in the draft: press Send",
  },
  "studio.putReplaced": { technical: ", in place of its {count}", friendly: ", in place of its {count}" },
  // RGB Studio on firmware without the Custom effect: said, not a quiet fallback. {effects} is "12 effects" or "no effects".
  "studio.noCustom": {
    technical: "This firmware has {effects}; Custom needs a build with it. Until then the effect goes on a layer's scene cells, drawn over the running effect.",
    friendly: "This keyboard's firmware has {effects}; running an effect as it is needs a build with Custom. Until then it goes on a layer's key lights, over the keyboard's own effect.",
  },
  "studio.effectOff": { technical: "Turn the effect off", friendly: "Turn the keyboard's effect off" },
  "studio.effectOffWhy": {
    technical: "With the effect off, the stored scene cells show alone.",
    friendly: "With it off, the key lights show alone.",
  },
  "studio.effectOffDraft": {
    technical: "Added to the draft, press Send: the effect goes off and the scene cells show alone",
    friendly: "Added to the draft, press Send: the keyboard's effect goes off and the key lights show alone",
  },
  "studio.effectOffDone": {
    technical: "The effect is off: the scene cells show alone",
    friendly: "The keyboard's effect is off: the key lights show alone",
  },
  "studio.run": { technical: "Load and run as Custom", friendly: "Run on the keyboard" },
  "studio.runs": {
    technical: "Loads the program in place of the keyboard's and selects the Custom effect, which runs it on every frame. The effect's speed and brightness still apply.",
    friendly: "Replaces the keyboard's own effect and switches to it. It keeps running with the app closed; the speed and brightness under Lights → Effects still apply.",
  },
  "studio.ran": { technical: "{effect} runs as the Custom effect", friendly: "{effect} runs on the keyboard" },
  "studio.ranDraft": {
    technical: "{effect} waits in the draft: Send loads it and selects Custom",
    friendly: "{effect} waits in the draft: Send puts it on the keyboard",
  },
  // A key's light (ui/lighting/LightsKeyTab.tsx, ui/keymap/KeyLightFields.tsx, EffectEditor.tsx).
  "keyLight.off": { technical: "Off", friendly: "Off" },
  "keyLight.offTip": { technical: "Key stays unlit", friendly: "Key stays unlit" },
  "keyLight.belowTip": { technical: "The effect shows through", friendly: "The effect shows through" },
  "keyLight.color": { technical: "Color", friendly: "Color" },
  "keyLight.below": { technical: "Layer below", friendly: "No color" },
  "keyLight.showsEffects": { technical: "RGB effects", friendly: "Effects on / off" },
  "keyLight.showsPolicy": { technical: "Lighting policy", friendly: "When lights stay on" },
  "lightTiming.period": { technical: "Period", friendly: "Cycle length" },
  "lightTiming.duty": { technical: "Duty", friendly: "Time lit" },
  "lightTiming.step": { technical: "Step", friendly: "Fade step" },
  "lightTiming.phase": { technical: "Phase", friendly: "Start offset" },
  // Generic Off state (homonym of keyLight.off for switches and selectors).
  "state.off": { technical: "Off", friendly: "Off" },
  // Layer lights, effects & background (ui/properties/, ui/lighting/).
  "rgb.lights": { technical: "Lights", friendly: "Lights" },
  "rgb.clearLightsConfirm": { technical: "Clear lights", friendly: "Clear lights" },
  "rgb.layerPolicy": { technical: "When several layers are on", friendly: "When several layers are on" },
  "rgb.policyTop": { technical: "Top layer only", friendly: "Top layer only" },
  "rgb.policyTopHint": { technical: "Only the topmost active layer lights", friendly: "Only the top active layer lights" },
  "rgb.policyStack": { technical: "Every active layer", friendly: "Every active layer" },
  "rgb.policyStackHint": { technical: "Every active layer lights, the top one wins", friendly: "Every active layer lights, the top one wins" },
  "rgb.wakeLayers": { technical: "Wake the lights while they are off", friendly: "Wake the lights while they are off" },
  "rgb.effect": { technical: "Effect", friendly: "Effect" },
  "rgb.background": { technical: "Background", friendly: "Background" },
  "rgb.palette": { technical: "Palette", friendly: "Color palette" },
  "rgb.bgValue": { technical: "Value", friendly: "Brightness" },
  "rgb.brightness": { technical: "Brightness", friendly: "Brightness" },
  // Status lights / conditional rules (ui/lighting/ConditionalRulesPanel.tsx, rules/*, StatusSetupsInFlows.tsx).
  "lighting.statusSetups": { technical: "Status setups", friendly: "Ready-made status lights" },
  "rules.add": { technical: "Add rule", friendly: "Add status light" },
  "rules.number": { technical: "Rule {number}", friendly: "Status light {number}" },
  "rules.condLayer": { technical: "Layer condition", friendly: "When a layer is on" },
  "rules.condOutputMode": { technical: "Output-mode condition", friendly: "Lighting policy" },
  "rules.condBattery": { technical: "Battery condition", friendly: "Battery level" },
  "rules.node": { technical: "Node", friendly: "Half" },
  "rules.nodeCentral": { technical: "0 · central", friendly: "Main half" },
  "rules.nodePeripheral": { technical: "{node} · peripheral", friendly: "Half {node}" },
  "rules.bleState": { technical: "BLE state", friendly: "Bluetooth state" },
  "rules.bondedSlot": { technical: "Bonded slot", friendly: "Paired computer" },
  "rules.condEffects": { technical: "Effects state", friendly: "While effects are on" },
  "rules.condOtherLayers": { technical: "Other layers", friendly: "Other layers" },
  "rules.condLocks": { technical: "Lock indicators", friendly: "Caps / Num / Scroll Lock" },
  "rules.condMaintenance": { technical: "Maintenance state", friendly: "Physical-presence lock" },
  "rules.condSplit": { technical: "Split transport", friendly: "How the halves connect" },
  "rules.moveTitle": { technical: "Move rules between layers", friendly: "Move status lights to another layer" },
  "rules.moveOne": { technical: "Move 1 rule to {layer}", friendly: "Move 1 status light to {layer}" },
  "rules.moveMany": { technical: "Move {count} rules to {layer}", friendly: "Move {count} status lights to {layer}" },
  // What stands over and beside the board while a light tab is open.
  "lights.lights": { technical: "Lights", friendly: "Lights" },
  "lights.screenNote": { technical: "Screen colors and timing differ a little from the keyboard's lights.", friendly: "Screen colors and timing differ a little from the keyboard's lights." },
  "lights.darkKeys": { technical: "Dark caps", friendly: "Dark caps" },
  "lights.lightKeys": { technical: "Light caps", friendly: "Light caps" },
  "lights.keycaps": { technical: "Keycaps", friendly: "Keycaps" },
  "lights.note.off": { technical: "The lights are off.", friendly: "The lights are off." },
  "lights.note.failed": { technical: "The effects cannot be drawn here.", friendly: "The effects cannot be drawn here." },
  "lights.note.customEmpty": { technical: "Custom stays dark until an effect is uploaded.", friendly: "Custom stays dark until an effect is uploaded." },
  "lights.note.approximate": { technical: "The effect is approximate: this keyboard's effects differ from the app's.", friendly: "The effect is approximate: this keyboard's effects differ from the app's." },
  "lights.note.screen": { technical: "Screen colors and timing differ a little from the keyboard's lights.", friendly: "Screen colors and timing differ a little from the keyboard's lights." },
  "lights.note.screenTyping": { technical: "Screen colors and timing differ a little from the keyboard's lights. Click a key to press it.", friendly: "Screen colors and timing differ a little from the keyboard's lights. Click a key to press it." },
  // The panel under the board while a light tab is open (ui/lighting/LightsEditor.tsx).
  "lights.effects": { technical: "Effects", friendly: "Effects" },
  "lights.only": { technical: "{effect} only", friendly: "{effect} only" },
  "lights.effectColor": { technical: "Color", friendly: "Color" },
  "lights.moreSettings": { technical: "More settings", friendly: "More settings" },
  "lights.effectBrightness": { technical: "Effect brightness", friendly: "Effect brightness" },
  "lights.barColors": { technical: "Colors", friendly: "Colors" },
  "studio.layerChoice": { technical: "Layer", friendly: "Layer" },
  "lights.tab.effects": { technical: "Effects", friendly: "Effects" },
  "lights.tab.key": { technical: "Per key", friendly: "Colors" },
  "lights.tab.status": { technical: "Indicators", friendly: "Status" },
  "lights.several": { technical: "{count} keys", friendly: "{count} keys" },
  "lights.back": { technical: "Whole keyboard", friendly: "Whole keyboard" },
  "lights.whole": { technical: "Whole keyboard", friendly: "Whole keyboard" },
  "lights.statusOn": { technical: "Status lights on {layer}", friendly: "Status lights on {layer}" },
  "lights.statusNone": { technical: "None on {layer} yet.", friendly: "None on {layer} yet." },
  "lights.pickKey": { technical: "Click a key on the keyboard.", friendly: "Click a key on the keyboard." },
  "lights.doneKey": { technical: "Done with this key", friendly: "Done with this key" },
  "lights.moreColours": { technical: "More colors", friendly: "More colors" },
  "lights.why": { technical: "Showing: {source}", friendly: "Showing: {source}" },
  "lights.whyEffect": { technical: "{name} effect", friendly: "{name} effect" },
  "lights.turnOffAll": { technical: "Turn off for all keys", friendly: "Turn off for all keys" },
  "lights.whyThen": { technical: "{source}, while it applies; else {next}", friendly: "{source}, while it applies; else {next}" },
  "lights.whyNone": { technical: "Showing: nothing", friendly: "Showing: nothing" },
  "lights.noLed": { technical: "This key has no light.", friendly: "This key has no light." },
  "lights.readOnly": { technical: "This keyboard can show key lights but not change them.", friendly: "This keyboard can show key lights but not change them." },
  "lights.paintHint": { technical: "Click or drag over keys to paint them.", friendly: "Click or drag over keys to paint them." },
  "lights.selectHint": { technical: "Click or drag over keys to select them.", friendly: "Click or drag over keys to select them." },
  // Status cards (ADR 0121).
  "status.lit": { technical: "{count} set", friendly: "{count} set" },
  "status.chooseOnBoard": { technical: "Choose on the board", friendly: "Choose on the board" },
  "status.leftHalf": { technical: "Left half", friendly: "Left half" },
  "status.rightHalf": { technical: "Right half", friendly: "Right half" },
  "status.maintenance": { technical: "Maintenance mode", friendly: "Maintenance lock" },
  "status.builtIn": { technical: "compiled", friendly: "built in" },
  "status.on": { technical: "on {layers}", friendly: "on {layers}" },
  "status.alsoOn": { technical: "also on {layers}", friendly: "also on {layers}" },
  "status.replaced": { technical: "Replaced {light} on {key}", friendly: "Replaced {light} on {key}" },
  "status.colorsOf": { technical: "{light} colors", friendly: "{light} colors" },
  "status.delete": { technical: "Delete the {light} light", friendly: "Delete the {light} light" },
  "status.pickKeys": { technical: "1 key, or 3 to 8 for a bar", friendly: "1 key, or 3 to 8 for a bar" },
  "status.done": { technical: "Done · {count}", friendly: "Done · {count}" },
  "status.resetOf": { technical: "Reset {state}", friendly: "Reset {state}" },
  "status.style.bands": { technical: "Equal bands", friendly: "Fill" },
  "status.style.stock": { technical: "Whole bar", friendly: "One color" },
  "status.chosen": { technical: "Selected", friendly: "Chosen" },
  "status.poweredOnly": { technical: "Powered only", friendly: "On USB power" },
} as const satisfies Record<string, Term>;
