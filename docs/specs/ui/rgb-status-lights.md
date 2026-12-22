# Status lights

## Purpose

Lights that follow a condition (a lock, the battery, a connection, a layer), ADR 0068, 0101. A key's status light is set on the Lights panel's RGB status keys tab, under "Shows", and listed there ([lights.md](lights.md)). The rule table and what the firmware lights on its own are closed at the bottom of the tab.

## Diagram

```
+--------------------------------------------------------------+
| Status:  Click a key, then choose what it shows …            |
|          [ Select ] [ Paint ]                                |
|          Shows  Caps Lock  Num Lock  Scroll Lock  Battery …  |
|          When on ●●●   When off ⊘●●                          |
|          STATUS LIGHTS ON BASE                               |
|          ● Left hand · row 2, column 4        Caps Lock   🗑 |
|          [ Status lights for your Glove80, in Flows ]        |
|          ▸ Status light rules                                |
|          ▸ Built-in lights                                   |
+--------------------------------------------------------------+
```

## Parts

| Part | Files |
|---|---|
| What a key shows, and its fields | `src/ui/keymap/KeyLightFields.tsx`, `src/ui/lighting/LightsStatusTab.tsx` |
| The list on the RGB status keys tab | `src/ui/lighting/LightsStatusTab.tsx` |
| Status setups in Flows (MoErgo boards) | `src/ui/lighting/StatusSetupsInFlows.tsx` |
| The rules you set, closed at the bottom of Status (in the draft until Send) | `src/ui/lighting/ConditionalRulesPanel.tsx`, `src/ui/lighting/rules/` |
| The firmware's own lights, read-only, closed at the bottom of Status | `src/ui/lighting/FirmwareRulesPanel.tsx`, `src/model/lighting/firmware-rules.ts` |

## States

- **On the board:** every status light set on the layer is lit, in its on color (a battery light: the color above its level).
- **Status setups** only on a board whose setups are Flows (`lighting.statusSetups`).
- **Shows** and the list need the rule table (`lighting.rules`). A battery bar is offered with several keys chosen.
- **The rules**: add, reorder, edit, remove; "waits for Send" while they are in the draft. On a connected keyboard, matching rules preview as `active` from the keyboard's live reports (including maintenance mode and automatic split-link state when the firmware reports them).
- **Built-in lights** where the firmware has compiled scenes or rules (`lighting.compiled`): counted, grouped, never editable.
- **With nothing set** the list says so.

## Messages

- RMK voice keeps the firmware's words ("Conditional rules", "Compiled rules", "Read-only from keyboard.toml · {N} cells · {M} active in this preview"); Friendly says "Your status lights", "Built-in lights" and what they do.

## Tests

`src/ui/lighting/LightsStatusTab.test.tsx` (both voices), `src/ui/lighting/LightsStatusTab.click.test.tsx`, `src/ui/every-light-removed.click.test.tsx`, `src/ui/lighting/ConditionalRulesPanel.click.test.tsx`, `src/ui/lighting/StatusSetupsInFlows.click.test.tsx`, `src/ui/lighting/FirmwareRulesPanel.test.tsx`, `src/ui/live/LiveMode.test.tsx`.
