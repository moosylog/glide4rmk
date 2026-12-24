# Status lights

## Purpose

Lights that follow a condition (a lock, the battery, a connection, a layer), ADR 0068, 0101. Each status light is a card on the Lights panel's Status tab, for the layer shown (ADR 0121, [lights.md](lights.md)). The light being edited is in the panel's left column. Where the panel is stacked (narrow window, editor beside), it is below the cards instead, and is scrolled into view when a set card is clicked and after a light is put on a key; never while a card waits for a key.

## Diagram

```
+---------------------+----------------------------------------+
| Left hand · row 4 × | [Caps Lock ●] [Num Lock +] [Scroll  +] |
| Caps Lock        🗑 | [  board    ]  on Magic                |
| When on  ●●●        | ▸ Advanced                             |
| When off ⊘●●        |                                        |
| [ + Add key ]       |                                        |
+---------------------+----------------------------------------+
```

## Parts

| Part | Files |
|---|---|
| The cards, and putting a light on a key | `src/ui/lighting/LightsStatusTab.tsx`, `src/ui/lighting/status/` |
| Recognising and changing a card's rules | `src/model/lighting/status-match.ts`, `status-cards.ts`, `status-light.ts` |
| Status setups in Flows (MoErgo boards), under Advanced | `src/ui/lighting/StatusSetupsInFlows.tsx` |
| The rules you set, under Advanced (in the draft until Send) | `src/ui/lighting/ConditionalRulesPanel.tsx`, `src/ui/lighting/rules/` |
| The firmware's own lights, read-only, under Advanced | `src/ui/lighting/FirmwareRulesPanel.tsx`, `src/model/lighting/firmware-rules.ts` |

## States

- **A set card** shows its colours, how many keys, and the board with them lit (locks). Clicking it chooses its key and writes nothing.
- **An unset card** is small, with "+". With a key chosen on the board a click puts the light there; else the card waits for one key (Escape, the card again or another layer ends the wait).
- **Another layer** with the light is named in a muted line ("on Magic", "also on Base"); a compiled one says it is built in.
- **The left column** has the light's name, its colours (reset to default, off), its keys with a delete each, "Add key" and "Delete all". A key without an LED says so.
- **A key bound to a lock** with no light on the layer is outlined.
- **On the board:** every status light set on the layer is lit, in its on color (a battery light: the color above its level).
- **Advanced** (closed, with the number set on this layer): a card per battery (each half on a split board), per Bluetooth profile and USB, per layer in use (on while that layer is), and Effects on/off, When lights stay on and the maintenance lock. A card shows only what the keyboard can do, or what already has a light.
- **A battery** on one key is a level light (level, below, above); on three to eight keys a bar (style, colors), its keys picked on the board and confirmed with Done, edited and deleted as one.
- **Without the rule table** (`lighting.rules`) there are no cards: the tab says what the layer has.
- **The rules**: what no card owns, on this layer or every layer: add, reorder, edit (key picked on the board), remove; "waits for Send" while they are in the draft. On a connected keyboard, matching rules preview as `active` from the keyboard's live reports.
- **Built-in lights** where the firmware has compiled scenes or rules (`lighting.compiled`): counted, grouped, never editable.

## Messages

- RMK voice keeps the firmware's words ("Conditional rules", "Compiled rules", "Read-only from keyboard.toml · {N} cells · {M} active in this preview"); Friendly says "Your status lights", "Built-in lights" and what they do.

## Tests

`src/ui/lighting/LightsStatusTab.test.tsx` (both voices), `src/ui/lighting/LightsStatusTab.click.test.tsx`, `src/ui/lighting/StatusAdvanced.click.test.tsx`, `src/ui/every-light-removed.click.test.tsx`, `src/ui/lighting/ConditionalRulesPanel.click.test.tsx`, `src/ui/lighting/StatusSetupsInFlows.click.test.tsx`, `src/ui/lighting/FirmwareRulesPanel.test.tsx`, `src/ui/live/LiveMode.test.tsx`.
