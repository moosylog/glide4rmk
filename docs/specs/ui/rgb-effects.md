# Effects

## Purpose

The firmware's effects across the whole keyboard, and the background under every key's light, in the Lights panel ([lights.md](lights.md), ADR 0016, 0068, 0099). RGB Studio's Run shows its result here.

## Diagram

```
 All                                   Advanced
 [ Effect        Flow + Reactive (o) ]  Second effect on top [(•) None] [Flow] …
 Palette [Amber v]   Speed ----o----    Effect brightness ----o----
 Moves on its own  [Gradient] [Flow] …  <the picked effects' own settings> [Defaults]
 Answers typing    [Reactive] …         [Show in RGB Studio (experimental) →]
                                        Background ●  [Solid|Breathe] Hue …
```

## Parts

| Part | Files |
|---|---|
| The switch, palette, speed and effect | `src/ui/lighting/LightsAllTab.tsx` |
| The second effect, each effect's settings, the background | `src/ui/lighting/LightsAdvancedTab.tsx`, `src/ui/properties/EffectParts.tsx` |
| The effects, staged and applied in one go | `src/ui/properties/useEffectsDraft.ts`, `src/ui/properties/EffectGallery.tsx`, `src/ui/lighting/EffectsApply.tsx` |
| The background, staged and applied on its own | `src/ui/lighting/BackgroundPanel.tsx` |
| What RGB Studio's Run left running | the effect named Custom (`PROGRAM_EFFECT`, `src/model/lighting/program-format.ts`) with a program in what you want |

## States

- **Effects** where the firmware has them (`lighting.extension`): the switch (value 0 is off), the effect, the effect on top with None where the firmware has a second slot, palette, brightness, speed, each picked effect's settings. Greyed out while off.
- **Groups:** the cards of each gallery are under **Moves on its own**, **Answers typing** and **Other effects** (Custom, and any name the app does not know): `groupedEffects`, `src/model/lighting/effect-kinds.ts`.
- **Two effects:** the switch reads "Flow + Reactive". A second effect that moves on its own, Rain excepted, shows "{second} can hide most of {first}."; it never blocks.
- **Custom** without an uploaded program says "nothing uploaded yet". On firmware without Custom its card is greyed, with "Custom is not in this keyboard's firmware." and **Open RGB Studio**.
- **Experimental**: the Custom card says so, and the Custom effect's name reads "Custom (experimental)" ([rgb-studio.md](rgb-studio.md)).
- **The Studio line** while the effect is Custom and a program is loaded: it runs (Live, or sent), or waits for Send (in the draft). "Show in RGB Studio (experimental) →" opens that tab.
- **Background** where the keyboard has `lighting.state`: alone on a keyboard without effects (the simulated Ortho 60).
- **Not offered** on a keyboard without lights (the plain 36).

## Messages

- The Studio line: RMK "Custom runs the effect program RGB Studio loaded ({N} bytes)." / "Custom will run the effect program RGB Studio put in the draft ({N} bytes): press Send."; Friendly "The effect from RGB Studio is running on the keyboard." / "The effect from RGB Studio runs once you press Send."
- The effect on top: RMK "Overlay effect", Friendly "Second effect on top".

## Tests

`src/model/lighting/effect-kinds.test.ts`, `src/ui/lighting/LightsEffects.test.tsx` (groups, warning, greyed Custom; both voices; the background alone on the Ortho 60, nothing on the plain 36), `src/ui/lighting/LightsEffects.click.test.tsx` (the Studio line after Run in Live and Draft, Studio opened from it; the background applied from the panel).

Each effect's card plays it (`src/ui/properties/EffectPreview.tsx`, ADR 0099): a small board drawn by the firmware's effect code, in the chosen palette and speed; an effect that answers typing gets made-up key presses. Custom plays the program the layout holds, and stays dark without one.
