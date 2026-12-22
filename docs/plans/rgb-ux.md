# RGB lighting for people who just want lights

**State: proposal. Nothing here is built; the project owner decides first.**

Looked at on the simulated Glove80, desktop (1440 × 900) and phone (390 × 844), with the RMK voice (the default). It builds on ADR 0016, 0035, 0050 and 0068, and would amend 0068.

## 1. What people want to do, and what it takes now

"Send" adds two clicks (Review & send, Send) in Draft, the default.

| Want | Now | Clicks | Other ways to the same thing |
|---|---|---|---|
| Lights off or on | sun button → RGB Overview… → Lights switch → Apply | 4 | the sliders by the name → RGB Overview; "What do you want to do?" |
| Brightness | sun → RGB Overview… → drag → Apply | 3 + drag | RGB Effects has a second slider, "Bright", for effects only |
| Colour one key | right-click the key → a swatch → Send | 2 + 2 | key → Key lighting → Color → swatch; Paint; Try out then "Keep these lights" |
| Colour several keys | key → Key lighting → Paint → pick → drag → Send | 5 + 2 | Select, then pick |
| Colour a whole layer | pick the layer, then Paint or Select across every key (there is no "all keys") → Send | many | Layer scenes → Copy to… (from a layer already lit); RGB Studio → Put on a layer |
| Battery on keys | key → Key lighting → Status light → Battery → Send | 4 + 2 | Lighting rules → Add rule; Flows → MoErgo Magic layer |
| Caps Lock on a key | key → Key lighting → Status light → Send | 3 + 2 | Lighting rules → Add rule |
| Pick an effect | sun → RGB Effects… → a card → Apply | 4 | RGB Overview → Effect › |
| Make a light go away | key → Key lighting → scroll to the foot → Remove | 4 | RGB Overview → Clear…; Layer scenes → Clear…; "Clear Lower's lights…" |

## 2. What is confusing

**Too many places.** Layout properties has eight tabs, five about light. On a phone two and a half show; the rest are found by sliding the tab row. RGB Overview mostly repeats the other tabs: it lists each source and links to the tab that holds it. Layer lights can be cleared in three places, the effect turned off in three, a status light made in three.

**The canvas and the menus blur.**
- The sun button has no label. It holds one canvas setting (Show lights) and two doors to the keyboard-wide window.
- The board has two looks. Normally a lit key is a filled colour; while Key lighting is open every cap turns pale with a glowing LED. It reads as another mode.
- The canvas shows only stored key lights. It keeps its colours while the lights are off, and shows nothing of the running effect or background.
- Try out stays on after leaving the Key lighting tab. Its lights then look like saved ones, and the "lights left on the keyboard" pill is hidden while Try out is on.

**Names.** The default voice speaks firmware.

| On screen | What it means |
|---|---|
| Layer scenes, scene cells, scene styles | colours per layer; lit keys; different lights |
| Lighting rules, compiled, read-only | status lights; built into the firmware |
| Overlay (a source) and Overlay effect | two unrelated things: try-out lights, and a second effect |
| Layer below (Key lighting) and "Same as layer below" (key menu) | the same idea, two names |
| Lights, Brightness, and Effects with "Bright" | two switches and two brightnesses |
| Appearance → colour; Flows "Looks & lighting" | colours a key on screen only, not a light |

**Saving.** Four behaviours, and no place says them side by side:

| Change | What happens |
|---|---|
| Key colours, status lights, rules, layer settings | wait in the draft for Send |
| Lights, brightness, effect, background | staged until Apply, which writes to the keyboard at once, even in Draft |
| "Turn off" on an Overview row | writes without an Apply |
| Try out | on the keyboard at once, never saved |

The setting that decides the second row is "RGB Apply: Device | Draft" in Settings, far from the buttons it changes.

**Far from the result.** Everything in the window covers the canvas, so an effect, brightness or background change is not seen on the drawing.

## 3. Proposal

### The rule

> **A key: on the canvas. The whole keyboard: in Lights.**

If you must point at a key to say it (its colour, its status light, painting, trying out, why it is lit), it is on the Keymap. If it holds for the keyboard or a whole layer (on or off, brightness, effect, clearing or copying a layer), it is in the one Lights tab. A status light made on a key is still listed there, as part of the whole.

### Tabs: five become two

Details · Firmware options · **Lights** · RGB Studio (Experimental) · Insights

```
Lights
+----------------------------------------------------------+
| Lights                                        On   (o)   |
| Brightness  --------o------                              |
| Effect      Rain                              [Change ▾] |
|             [ Apply to the keyboard ]  [Revert]          |  only when changed
|----------------------------------------------------------|
| LAYER COLOURS                    saved with Send         |
| Lower    10 keys      [Edit on the keys] [Copy…] [Clear…]|
| Base     none         [Edit on the keys]                 |
| Magic    none         [Edit on the keys]                 |
|----------------------------------------------------------|
| STATUS LIGHTS                    saved with Send         |
| On 6 keys             [Ready-made setups] [Clear…]       |
| ▸ Edit the list (11)                                     |
|----------------------------------------------------------|
| ▸ More effect options   second effect, palette, speed,   |
|                         effect brightness, its settings  |
| ▸ Background                                             |
| ▸ Layers                several on at once, wake lights  |
| ▸ Built in and limits   firmware lights, how full        |
+----------------------------------------------------------+
```

"Change ▾" opens the effect cards in place. A phone gets the same single column.

### The canvas

```
                              [ Key colours (o) ]  [ Lights… ]  [ − 100% + ]
```

- The sun button and its menu become two labelled controls: the view switch, and the door to Lights.
- One look for the board, with the Key lighting tab open or not.
- A line over the board when the drawing is not what the keyboard shows: "Lights are off" or "Effect running: Rain".
- While Try out is on and its tab closed, a pill: "Trying out · Stop".

### Saying where it goes

- Each block of Lights says it once ("saved with Send", or the Apply button's own words).
- A "Turn off" acts like the switch it sits by: one Apply bar for lights, effect and background.
- Settings' "RGB Apply: Device | Draft" reads "Lights and effects: Apply at once | Wait for Send".
- What is written when stays as it is: nothing is written while you drag (flash wear).

### Moves, merges, renames, removals

| Now | Becomes |
|---|---|
| RGB Overview tab | merged into Lights; its stack order is one line under the heading and stays in "Why is this key lit?" |
| RGB Effects tab | Lights: Effect, More effect options, Background |
| Layer scenes tab | Lights: Layer colours; its settings under Layers; "lights kept in this browser" with it |
| Lighting rules tab | Lights: Status lights (list, add, reorder, move between layers, revert, setups in Flows); built-in ones under Built in and limits |
| RGB Studio tab | stays, Experimental; reached from its tab and the Custom effect card |
| Overview's Clear for try-out lights | the "Trying out" pill, and Key lighting's "Clear try-out lights" |
| Sun button menu | removed: "Key colours" switch and "Lights…" button |
| "Paint keys on the Keymap →" | removed; "Edit on the keys" does it, per layer |
| Key lighting tab, key menu swatches, Paint, Select, Try out, Why is this key lit? | stay |
| Layer scenes / Layer lights | Layer colours |
| Lighting rules | Status lights |
| Overlay, Tried-out lights | Try-out lights |
| Overlay effect, Effect on top | Second effect |
| Layer below | Same as layer below |
| Bright (effects) | Effect brightness |
| scene cells, scene styles | key lights, different lights (the firmware's words stay in the lighting report) |
| Appearance's colour | "Colour in this app (not a light)" |

Nothing people can do today goes away: every action above has a row, and the per-source removals stay ("Turn off" for effect and background is their switch).

### Rejected: a Lighting screen of its own

A top-level Lighting mode with the board beside every control would show results next to settings. Rejected: it needs a second board with its own selection and painting beside the Keymap's, it is what ADR 0016 removed because people did not know which screen to use, and on a phone there is no room for both. The line over the board and the fewer places get most of the gain.

Also turned down: keeping five tabs and only renaming them, which leaves the question of which one to open.

### To decide

1. Plain lighting words in the RMK voice too (proposed), or only in Friendly? Making Friendly the default would change the whole app.
2. Try out after leaving its tab: keep it on with a pill (proposed), or end it?
3. The one board look: filled colours (proposed) or the glowing LEDs?
4. RGB Studio: its own tab while Experimental (proposed), or folded into Lights?

## 4. Steps

One commit each, in this order; each is usable alone. Every step updates its page in `docs/specs/ui/`; the new ADR comes with step 4.

| # | Step | Files | Tests |
|---|---|---|---|
| 1 | Plain names (table above) | `src/ui/terms-lighting.ts`, `src/ui/terms.ts`, `src/ui/properties/LayoutProperties.tsx`, `src/ui/keymap/KeyAppearance.tsx`, `docs/glossary.md`, `docs/wording.md` | `src/ui/rgb-names.click.test.tsx`, `src/ui/terms.test.ts`, the section tests that match words |
| 2 | Try out stays visible | `src/ui/draft/TryOutPill.tsx` | `src/ui/keymap/LayerLighting.click.test.tsx` |
| 3 | Say where it saves | `src/ui/SettingsPanel.tsx`, `src/ui/terms.ts`, `src/ui/properties/LayerLightsSection.tsx`, `src/ui/properties/StatusLightsSection.tsx` | `src/ui/SettingsPanel.test.tsx`, the two sections' tests |
| 4 | Lights tab, first half: Overview and Effects become one, with one Apply bar | a new LightsSection beside `src/ui/properties/OverviewSection.tsx` and `EffectsSection.tsx`, `src/ui/lighting/LightsPanel.tsx`, `src/ui/lighting/BackgroundPanel.tsx`, `src/ui/properties/useEffectsDraft.ts`, `src/workbench/properties-tabs.ts`, `src/workbench/what-you-want.ts`, `src/ui/terms-want.ts` | `src/ui/properties/OverviewSection.click.test.tsx`, `EffectsSection.click.test.tsx`, `src/ui/every-light-removed.click.test.tsx`, `src/ui/want/what-you-want.click.test.tsx` |
| 5 | Layer colours move into Lights; that tab goes | `src/ui/properties/LayerLightsSection.tsx`, `LayerLightingSettings.tsx`, `StudioOutput.tsx`, `src/workbench/properties-tabs.ts` | `src/ui/properties/LayerLightsSection.click.test.tsx`, `StudioSection.click.test.tsx` |
| 6 | Status lights move into Lights; that tab goes | `src/ui/properties/StatusLightsSection.tsx`, `src/workbench/properties-tabs.ts`, `src/workbench/what-you-want.ts` | `src/ui/properties/StatusLightsSection.click.test.tsx`, `src/ui/lighting/StatusSetupsInFlows.click.test.tsx` |
| 7 | Canvas: the two labelled controls, the lines over the board | `src/ui/keymap/LightsButton.tsx`, `KeymapCenter.tsx`, `CanvasPill.tsx` | `src/ui/keymap/LightsButton.test.tsx`, `KeymapCenter.click.test.tsx` |
| 8 | One board look | `src/ui/keymap/KeymapCenter.tsx`, `src/ui/canvas/keys.tsx` | `src/ui/KeyboardCanvas.test.tsx`, `src/ui/keymap/LayerLighting.click.test.tsx` |

Steps 4 to 6 keep every file under 500 lines by composing the existing sections, not by copying them.
