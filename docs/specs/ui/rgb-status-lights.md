# Status lights

## Purpose

Lights that follow a condition (a lock, the battery, a connection, a layer), on the Lights panel's Status tab ([lights.md](lights.md), ADR 0068, 0100): the clicked key's status light, the board's status setups in Flows and the rules you set. What the firmware lights on its own is read-only, under Advanced.

## Diagram

```
+--------------------------------------------------------------+
| STATUS SETUPS                                                |
| [ Status lights for your Glove80, in Flows ]                 |
| YOUR STATUS LIGHTS                                           |
| 11 of 64, saved on the keyboard. Lower in the list wins …    |
|  1 ● LH-T1  battery 0 ≤20%, discharging · Solid   ↑ ↓ 🗑     |
|  …                                         [ Add rule ]      |
| BUILT-IN LIGHTS                                              |
| Built into the keyboard's firmware, so they can't be changed |
| here: 86 key lights, 12 showing now.                         |
| ▸ Show the 9 kinds                                           |
+--------------------------------------------------------------+
```

## Parts

| Part | Files |
|---|---|
| The tab | `src/ui/lighting/LightsStatusTab.tsx` |
| Status setups in Flows (MoErgo boards) | `src/ui/lighting/StatusSetupsInFlows.tsx` |
| The rules you set (in the draft until Send) | `src/ui/lighting/ConditionalRulesPanel.tsx`, `src/ui/lighting/rules/` |
| The firmware's own lights, read-only | `src/ui/lighting/FirmwareRulesPanel.tsx`, `src/model/lighting/firmware-rules.ts` |

## States

- **Status setups** only on a board whose setups are Flows (`lighting.statusSetups`).
- **Your status lights** with the rule table (`lighting.rules`): add, reorder, edit, remove; "waits for Send" while they are in the draft. On a connected keyboard, matching rules preview as `active` from the keyboard's live reports (including maintenance mode and automatic split-link state when the firmware reports them).
- **Built-in lights** where the firmware has compiled scenes or rules (`lighting.compiled`): counted, grouped, never editable.
- **With nothing set** and setups on offer, the list is only their button.

## Messages

- RMK voice keeps the firmware's words ("Conditional rules", "Compiled rules", "Read-only from keyboard.toml · {N} cells · {M} active in this preview"); Friendly says "Your status lights", "Built-in lights" and what they do.

## Tests

`src/ui/lighting/LightsStatusTab.test.tsx` (both voices), `src/ui/lighting/LightsStatusTab.click.test.tsx`, `src/ui/every-light-removed.click.test.tsx`, `src/ui/lighting/ConditionalRulesPanel.click.test.tsx`, `src/ui/lighting/StatusSetupsInFlows.click.test.tsx`, `src/ui/lighting/FirmwareRulesPanel.test.tsx`, `src/ui/live/LiveMode.test.tsx`.
