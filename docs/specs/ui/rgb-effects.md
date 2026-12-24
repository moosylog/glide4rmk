# Effects

## Purpose

The firmware's effects across the whole keyboard, and the background under every key's light, in the Lights panel ([lights.md](lights.md), ADR 0016, 0068, 0099). RGB Studio's Run shows its result here.

## Diagram

```
 Left of the panel              The tab
 [ Lights   On        (o) ]     CONTINUOUS EFFECTS    [Gradient] [Flow] …
 Brightness ----o----           EFFECTS ON KEY PRESS  [Reactive] …
 [ Effects  Rain + Reactive (o)]▸ Second effect: Reactive
 Color palette [Amber v]        [Show in RGB Studio (experimental) →]
 Speed ----o----                Background ●  [Solid|Breathe] Hue …
 Rain only          [Defaults]
 Color ----o----
 ▸ More settings
```

Where the panel is stacked (below `lg`, or the editor beside the board), the switch, palette, speed and settings are above the cards instead.

## Parts

| Part | Files |
|---|---|
| The cards, the second effect with its settings | `src/ui/lighting/LightsEffectsTab.tsx` |
| The switch, palette, speed, the first effect's settings | `src/ui/lighting/EffectControls.tsx`, `src/ui/properties/EffectParts.tsx` |
| Which place they are in | `src/ui/lighting/LightsEditor.tsx` |
| The effects, each pick stored at once (ADR 0103) | `src/ui/properties/useEffectsDraft.ts`, `src/ui/properties/EffectGallery.tsx` |
| The background | `src/ui/lighting/BackgroundPanel.tsx` |
| What RGB Studio's Run left running | the effect named Custom (`PROGRAM_EFFECT`, `src/model/lighting/program-format.ts`) with a program in what you want |

## States

- **Effects** where the firmware has them (`lighting.extension`): the switch (value 0 is off), the effect and the second effect, each with None where the firmware has a second slot (closed until opened, named "Second effect: {name}", "Plays on top of the first."). A click on the chosen card is None. None for the first effect moves the second down, or switches the effects off where there is none (the firmware always has a first). While off, the settings are greyed; the cards stay, and a pick of either effect switches the effects on.
- **Settings:** palette and speed are both effects'. "{effect} only", with Defaults, heads an effect's own settings, under the firmware's names, except its color setting (a name ending in "hue"), which reads "Color" and shows once. The first effect's color is in view; "More settings" (closed) has Effect brightness, which is both effects', then the first effect's other settings. The second effect's settings are with its cards; the same effect in both slots has one set.
- **Groups:** the cards of each gallery are under **Continuous effects**, **Effects on key press** and **Other effects** (Custom, and any name the app does not know): `groupedEffects`, `src/model/lighting/effect-kinds.ts`.
- **Two effects:** the switch reads "Flow + Reactive". A second effect that moves on its own, Rain excepted, shows "{second} can hide most of {first}."; it never blocks.
- **Custom** without an uploaded program says "nothing uploaded yet". On firmware without Custom its card is greyed, with "Custom is not in this keyboard's firmware." and **Open RGB Studio**.
- **Experimental**: the Custom card says so, and the Custom effect's name reads "Custom (experimental)" ([rgb-studio.md](rgb-studio.md)).
- **The Studio line** while the effect is Custom and a program is loaded: it runs (Live, or sent), or waits for Send (in the draft). "Show in RGB Studio (experimental) →" opens that tab.
- **Background** where the keyboard has `lighting.state`: alone on a keyboard without effects (the simulated Ortho 60).
- **Not offered** on a keyboard without lights (the plain 36).

## Messages

- The Studio line: RMK "Custom runs the effect program RGB Studio loaded ({N} bytes)." / "Custom will run the effect program RGB Studio put in the draft ({N} bytes): press Send."; Friendly "The effect from RGB Studio is running on the keyboard." / "The effect from RGB Studio runs once you press Send."
- The second effect is "Second effect: {name}" in both voices.

## Tests

`src/model/lighting/effect-kinds.test.ts`, `src/ui/lighting/LightsEffects.test.tsx` (groups, warning, greyed Custom; both voices; the background alone on the Ortho 60, nothing on the plain 36), `src/ui/lighting/LightsEffects.click.test.tsx` (the Studio line after Run in Live and Draft, Studio opened from it; the background turned on from the panel).

Each effect's card plays it (`src/ui/properties/EffectPreview.tsx`, ADR 0099): a small board drawn by the firmware's effect code, in the chosen palette and speed; an effect that answers typing gets made-up key presses. Custom plays the program the layout holds, and stays dark without one.
