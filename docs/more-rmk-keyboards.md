# More RMK keyboards (parked)

**Status:** Partly parked, 2026-12-24. What it takes for GLIDE4RMK to work with RMK keyboards beyond the Glove80 and Go60. A keyboard on standard RMK opens, without what standard RMK does not have (ADR 0130); the rest starts with a conversation, not code.

## 1. The protocol decides it

GLIDE4RMK speaks Rynk as `colonelpanic8/rmk` (branch `assembled`, pinned in `flake.nix`) builds it. Upstream RMK (`rmk-rs/rmk`) has Rynk too. Read from both on 2026-11-23 (fork `6b1ac3d`, upstream `19590a8`); the fork has since moved onto upstream's base (`1385c13`):

- **Versions:** both are Rynk 0.3 now. While the major version is 0, hosts require an exact match (`rmk-types/src/protocol/rynk/mod.rs`).
- **The handshake matches:** the fork's `DeviceCapabilities` is upstream's (`max_morses`, `max_connections`, `dongle_profile`), and so are the connection report (a status per BLE profile and the selected one) and combo layer masks.
- **The fork has about three times upstream's commands** (162 to 50): lighting, pointing, layer names and layer state, modifier state, tap-hold profiles, behavior options, the split link and maintenance mode are fork-only. The fork moved its split latency commands off `0x0706`, which is `DisconnectBleProfile` in both.
- **Combos differ under one name:** both have `GetCombo`, but standard RMK keeps one layer where the fork keeps a mask, and the app uses the fork's `GetComboDefinition`.
- **One key differs under one number:** the seventh kind of `KeyAction` is `Sticky` in standard RMK (since 2026-12-21) and `LayerModTap` in the fork. The app leaves such a key as it is and shows it as one it does not know; most sticky keys (all with the default profile) cannot be read by the fork's client at all, and then the keyboard does not open, which the start screen says (ADR 0132).
- **Most RMK keyboards run Vial,** RMK's default; Rynk is experimental there and mutually exclusive with Vial. Upstream's docs also say browser USB is not available yet for Rynk (WebHID over Bluetooth only); whether GLIDE4RMK's USB connection depends on the fork is not checked.

### What the app asks that standard RMK does not have

| When | Commands | Without them |
|---|---|---|
| Opening | `GetLayerState` | The default layer and the highest one that is on (`link-keymap.ts`) |
| Opening | `GetLayerMetadata` | Layers are numbered; none can be named, added, moved or deleted |
| Opening, every read | `GetComboDefinition(Bulk)` | No combos on any screen; those on the keyboard stay as they are |
| Opening, every read | `GetBehaviorOptions`, `GetAutoMouseLayerConfigs` | Not offered; a file leaves them out |
| Opening | `GetMorseProfileState`, `GetMorseHoldTriggerPositions` | No tap-hold profiles |
| Opening | `GetPointingConfig`, `GetBuildInfo`, `GetModifierState`, `GetMaintenanceMode`, `GetSplitTransport` | Not offered, or "not reported" |
| Opening | the lighting commands | Not asked: the keyboard says it has no lighting over Rynk |
| Send | the `Set` of each of the above | Never sent: a part that was not read is not written |

Standard RMK also keeps some commands locked until the keyboard's unlock keys are held (key test, flashing mode, reset, forgetting a Bluetooth profile). The app says so where the button was pressed, and asks for the lock before flashing mode, which the keyboard would ignore without an answer; it cannot unlock it yet (todo 120).

The choices:

- **Upstream the fork's protocol additions** into `rmk-rs/rmk`: every RMK keyboard built with Rynk then works. Needs colonelpanic8 and RMK's maintainers; not work in this repo.
- **A second client for upstream Rynk**, chosen at the handshake, so that its combos and sticky keys can be read too. Medium to large, and it follows an unstable protocol.
- **Vial**: a second protocol and its own project; left out.

## 2. What already works once a board speaks GLIDE4RMK's protocol

- **Its shape:** the firmware sends its physical layout (`GetLayout`), so the board draws itself without a profile.
- **No RGB:** screens follow the capabilities; a board without lighting hides Lighting (the simulated Plain 36), and an imported file brings its keys and behaviors with its lights left out and named.
- **Rotary encoders:** from the firmware's layout, drawn and editable (the simulated stub 48 and Ortho 60).
- **Trackballs, trackpoints, touchpads:** their settings work without a profile (listed as "Device 0" …); only their place on the canvas comes from a profile (the Go60's pads). Either each profile gives positions, or the firmware's layout learns to carry them.
- **Displays (OLED):** RMK drives them, but neither protocol has a command for them, so there is nothing to configure until the firmware exposes something (a renderer, a logo).

## 3. Per board, once 1 is settled

A profile in `model/boards/profiles/` (name, labels, key groups for the Flows, pointing positions, add-ons, firmware targets), one small PR a board, and a simulated board when it brings new hardware, so the smoke test covers it. A board without a profile still works; the person can mark its key groups for the Flows that need them, and the layout keeps them (ADR 0057).

Candidates: the RMK ports RMK's README lists (ZSA Moonlander, Planck EZ and Voyager, Urchin, Lunakbd, sessile, dactyl-lynx …). The ZSA boards fit OMA, whose users already have Oryx layouts.

## Order

Try a real keyboard on standard RMK over Bluetooth, and settle the protocol with colonelpanic8. Then profiles one board at a time, pointing positions as boards need them; displays wait for the firmware. Nothing here was tried on a keyboard other than the MoErgo boards.
