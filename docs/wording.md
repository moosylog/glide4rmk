# Wording: the open gaps

What the two voices of the app's words (`src/ui/shared/terms.ts`, ADR 0006 and 0040) do not cover yet, by screen, as `ui/shared/areas.ts` and the top bar open them. A screen moves its words into the table when it is next worked on; the guard (`src/architecture/wording.ts`) keeps a word the table already holds from being written into any screen. A screen with no gap is not listed.

| Screen | Words not in the table yet | The RMK voice could show |
| --- | --- | --- |
| Side panel (layers, combos) | — | a combo's `[[combo]]` fragment from the layout file |
| Keymap: canvas, key menu, hover card, Key details | — | the hover card could show the key's layout-file token, as Key details' RMK view does |
| Key editor | slot names in the slot list (the terms `slot.*` exist) | the binding in layout-file text under the slots; RMK's action names (`MT`, `LT`, `TH`, `TD`) beside each behavior |
| Key picker | — | each tile's keycode (`KC_BSPC`) as a hint |
| Tap timing panel | — | the profile's layout-file keys (`hold_timeout`, `gap_timeout`) |
| Touchpads: the pad on the canvas and its window | — | the `[[pointing.device]]` and `[[pointing.override]]` entries from the layout file |
| A key's light | — | LED index; effect ids and HSV wire values |
| Behavior Library and All your behaviors | the filters (Everything, Not used, In use: "In use" is also a status light's word), the search placeholder | — |
| Behavior editors (macro, tap pattern, fork, profile) | macro step words (Tap, Press, Release, Text, Wait) | a Visual \| layout file switch in the header, as GLIDE's Visual \| DTS |
| Transforms (Quick changes) | — | the operation's name (`swap_keys`) and its inputs, as Flows call it |
| Profiles | "None created yet", "Create" | the profile's layout-file keys |
| Properties → This keyboard | — | the capability record's field names (`max_combos`, `num_ble_profiles`) next to each fact |
| Properties → Test keys, doing now | "Layer stack" | the active-layer bitmask and modifier byte as Rynk reports them |
| Properties → Details | — | the capability record's field names |
| Properties → Timings, Add-ons | — | each option's key in the layout file |
| Lights panel → Colors, each layer's lights | — | scene counts as the firmware gives them |
| Lights panel → effects | — | effect ids, palette ids, scene counts as the firmware gives them |
| Properties → Status lights | — | the rule's predicate as encoded (`ble_state`, `led_id`) — the cell already says LED |
| Review & send | — | the planned writes, item by item (`set_keymap` row 3), as `planSync` makes them |
| Connection chip | the two mode sentences | the transport (`webhid`, `ble`) |
| Flows | — | the operations a Flow returned, by name, before they run |
| Open, Save, connect screen, transfer report | — | the format's own name (MoErgo TOML, Layout Editor JSON) is already shown |
| Guard and messages | messages that name a part pass its name in | — |

A word that is also a plain word elsewhere (Tap, Hold, Pause, Release, Lighting) gets a technical text of its own (Tap action), or every other use of the word would have to ask for the term too. The RMK voice's extra column needs one shared piece: a key's action, a combo or a behavior as the layout file writes it. Key details has it for keys (`workbench/key-report-file.ts`, ADR 0041); the key editor and the combo card can show the same text.
