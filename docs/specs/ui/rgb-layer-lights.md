# Layer colours (Layer scenes)

## Purpose

Every layer's own key lights: what can be done to them one layer at a time (copy, clear), from the layer's ⋮ menu in the left list, and what all layers share, under the Lights panel's Colors tab ([lights.md](lights.md), ADR 0068, 0119).

## Diagram

```
 Layer list, ⋮ on a lit layer        Colors, under the key's colour
+------------------------+          +-------------------------------------------+
| Rename                 |          | Almost full: 135 of 160 key lights …      |
| …                      |          | ▸ How layers light                        |
| Copy lights to…        |          +-------------------------------------------+
| Clear lights…          |
+------------------------+
```

## Parts

| Part | Files |
|---|---|
| The menu entries | `src/ui/sidepanel/useLayerLightsMenu.tsx` |
| Copying and clearing: the questions and messages | `src/ui/lighting/useLayerLights.ts` |
| Under Colors: unused slots, the budget, How layers light | `src/ui/properties/LayerLightsSection.tsx` |
| How layers light, wake layers, lights kept in this browser | `src/ui/properties/LayerLightingSettings.tsx` |
| The budget, and its red line | `src/model/lighting/scene-budget.ts`, `src/ui/lighting/SceneBudgetLine.tsx` |
| Where a change went, for its message: the io's answer (`went`, `src/workbench/io-result.ts`), in words | `src/ui/lighting/whereItGoes.ts` (`whereItWent`) |
| Clearing a layer, copying one | operations `clear_scene_cells` (with `layers`) and `copy_layer_lights` (`src/operations/lighting.ts`) |

## States

- **Menu**: "Copy lights to…" and "Clear lights…" only on a layer with lights. Copy lists the other layers of the list; onto a layer that has lights it asks first ("Undo brings them back"). Clear always asks. Status lights stay in both: they are removed on the Status tab.
- **A slot the list does not show** that has lights: a line on Colors names it, with Clear lights….
- **The budget** is silent below 80% of both limits (key lights, different lights). From 80% a warning says which is nearly full. Over a limit the line is red and names the layers to clear (cells over) or says to reuse colours and effects (styles over, when the firmware reports its style pool).
- **How layers light** is closed until opened.
- **Not offered** on a keyboard without `lighting.scenes`.

## Messages

- "{layer} cleared {where}", "{from}'s lights copied to {to} {where}" (RMK: "scene cells"), where {where} is "on the keyboard", "in the draft: press Send" or "in the layout".
- Refused (no room, say): "Nothing changed: {why}".

## Tests

`src/ui/properties/LayerLightsSection.test.tsx` (both voices), `src/ui/properties/LayerLightsSection.click.test.tsx` (copy and clear from the menu on the simulated Glove80 and the Go60; an unused slot and the plain Glove80 file), `src/operations/lighting.test.ts`.
