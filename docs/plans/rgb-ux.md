# One place for lights, showing what the keyboard shows

**State: proposal, third version. Nothing here is built; the project owner decides first.**

Mockups (private to the owner until shared): [GLIDE4RMK lights, future state](https://claude.ai/artifact/8Q3YNMpfT37cRHoLXZVLxJ): the Lights view, a selected key, choosing an effect, the Keys view and a phone. They show the second version: a panel on the right and a simplified top bar, which §3 no longer proposes. It builds on ADR 0035 and 0050, and would amend 0016, 0024 and 0068.

The goal, from the owner: one place where what you see is what you get.

## 1. What the first version got wrong

It proposed five tabs becoming one "Lights" tab in Layout properties, with the keys coloured on the Keymap. Checked against the code and the app:

| Finding | Consequence |
|---|---|
| No screen would have shown the whole result: the window covers the board, and the board draws stored key lights and built-in cells only | It did not meet the goal; a line saying "Effect running: Rain" is not seeing it |
| The two board looks differ in content, not only style: the normal one leaves out status lights, the Key lighting one shows them | "Pick one look" was not enough |
| Neither shows the effect, the background, brightness or "Lights off" | The same |
| Layout properties' Live mode draws lighting a third time, and says it has no moving effect frames | It was missed |
| "Lights and effects are written at once" holds only with Settings' RGB Apply on Device; "key colours wait for Send" only in Draft | The saving rule was stated too simply |
| The other-half-behind warning (ADR 0064) would have ended up in a closed section | It must stay in view |
| `openProperties` calls in the key editor, RGB Studio's output, RGB Effects and "What do you want to do?" point at tabs that would go | The steps did not list them all |

What held: the list of what people want, the duplicates, the jargon and the plain names.

## 2. What people want to do, and what it takes now

"Send" adds two clicks (Review & send, Send) in Draft, the default.

| Want | Now | Clicks |
|---|---|---|
| Lights off or on | sun button → RGB Overview… → Lights switch → Apply | 4 |
| Brightness | sun → RGB Overview… → drag → Apply | 3 + drag |
| Colour one key | right-click the key → a swatch → Send | 2 + 2 |
| Colour several keys | key → Key lighting → Paint → pick → drag → Send | 5 + 2 |
| Battery on keys | key → Key lighting → Status light → Battery → Send | 4 + 2 |
| Pick an effect | sun → RGB Effects… → a card → Apply | 4 |
| Make a light go away | key → Key lighting → scroll down → Remove | 4 |

What is confusing:

- **Places.** Five of the eight Layout properties tabs are about light; a phone shows two and a half tabs. The sun button, the key editor's tab, the key menu, Paint, Try out and Live mode are more places.
- **Names.** The default voice speaks firmware: "Layer scenes", "scene cells", "Lighting rules", "compiled", "Overlay" (try-out lights) beside "Overlay effect" (a second effect).
- **Saving.** Waits for Send, waits for Apply, writes at once, or is never saved (Try out), and nothing shows which.

## 3. Proposal

> **A Keys | Lights switch on the board. Under Lights the board shows what the keyboard shows, and the panel under it holds everything about light.**

Three rules come first:

- **For someone who has never seen a firmware word.** Pictures and the board explain; text does not. A screen has at most one line of help.
- **Only lighting changes.** The top bar, the layer list, the canvas and the key editor stay where they are and work as they do.
- **Nothing that looks new.** Lights is built from the parts the app already draws. No new window, pop-up, button shape, tab style or colour. Where a part is missing, the plan changes, not the app's look.

| Needed for | The part the app has |
|---|---|
| Keys \| Lights | `Segmented`, as in the Friendly \| RMK pill |
| The panel's tabs | the key editor's icon tabs |
| Buttons, headings | `Button`, `SectionLabel` (`src/ui/kit.tsx`) |
| Steady / Blink / Breathe | `Segmented` |
| Colours | the swatches of `src/ui/lighting/ColorChoice.tsx` |
| Effect cards | the cards of `src/ui/properties/EffectGallery.tsx`; playing is new inside the same card |
| Putting an effect on the keyboard | `ApplyBar` with today's words |
| Questions and notes | `askConfirm`, `showToast` |

```
 top bar, unchanged (Import, Save, Device, Draft, Check layout, Flows …)
+-----------+----------------------------------------------------------+
| LAYERS    |                                                          |
| Base      |        the board, as the keyboard lights it              |
| Lower     |                                                          |
| Magic     |                                     [Keys|Lights] [sun] [zoom]
| Games     +------------------+--------+------------------------------+
| (as now)  | Lights      (on) | All    | Effect    [ Flow        > ]  |
|           | Brightness ---o- | Key    | Colours   [ Amber       v ]  |
|           |                  | Status | Speed     -----o----         |
|           |                  | ...    |                              |
|           |                  | Advanced                              |
+-----------+------------------+--------+------------------------------+
```

The panel is the key editor's own shape: what is chosen on the left, the same kind of icon tabs, the choices on the right.

| Tab | Holds |
|---|---|
| All | effect, its colours and speed |
| Key | the clicked key: a few colours and "…" for any other, Steady / Blink / Breathe, Off, No colour; Paint and Select |
| Status | the status lights that are set, ready-made setups first, Add |
| Advanced | second effect, each effect's own settings, Custom and RGB Studio, Try out, copy and clear layers, built-in lights, limits, background where it can be seen |

Lights and Brightness sit at the left on every tab. A phone stacks the same parts under the board.

### Saying it without text

| Instead of | Show |
|---|---|
| Lines explaining an effect | a card that plays it; a typing effect plays made-up key presses, so it never looks switched off |
| "Effects that react" | two headings over the cards: **Moves on its own**, **Answers typing** |
| "Clicking previews only" | the board plays the pick; the button appears, worded as the app words it today |
| A paragraph on what covers what | "Why it looks like this" on the clicked key, one line |
| An empty status list | one button, "Ready-made setups" |
| "Pretend" | "Preview: Battery low · Charging · USB", only for conditions your lights use |

"With your changes / On the keyboard now" appears only while the two differ. The note on screen colours against LEDs is a tooltip.

### What "what you see is what you get" means here

The board composes every source in the firmware's order: background, effect and second effect, layer colours with the built-in cells, try-out lights, status lights, the output indicator; then lights on or off and brightness. On the Glove80 and Go60 the effect layer is solid on every LED, so the background never shows (§4).

- **Effects** can be exact in motion. They come from [rmk-palettefx](https://github.com/colonelpanic8/rmk-palettefx) (Apache-2.0, `no_std`, apart from any LED driver), the crate the firmware runs. Tried: it builds natively and renders all twelve built-in effects for 80 keys; the mockups use those frames. The newest revision adds Custom as a thirteenth and leaves the twelve as they were. Not tried: the WebAssembly build (the target could not be installed in that workspace). RGB Studio's Custom effect already has an interpreter (`src/model/lighting/program-vm.ts`), with the newest firmware's program version and limits; their frames were not compared.
- **Status lights** follow the keyboard's real state; "Preview" shows the others. Only conditions your lights use get a button.
- **Reactive effects** need key presses: a click on a key plays as a press.
- **Not the same:** a screen's colours and dim levels against LEDs, and the animation's timing against the keyboard's.
- **Try-out lights:** the Glove80 and Go60 firmware holds 64 of them at once, fewer than a Glove80's 80 keys. The app does not check this and the simulated boards allow one per LED, so the panel must show the limit.
- **Version:** the preview's effect code must match the firmware's. When the keyboard's effect list is not the one built in, the board says the effect is approximate.

### A file with no keyboard

Everything under Lights works on an opened file, with no keyboard or firmware attached. That is a requirement of every step.

Checked today on an offline Glove80: the file lists all thirteen effects, both slots can be set, and the two picks survive saving and opening again.

| Part | With a file |
|---|---|
| Effect frames | the effect code ships inside the app; nothing is read from a keyboard |
| Key positions | the app's offline board, which is within 4% of the firmware's layout map on every key |
| Picker, groups, warning | as with a keyboard; nothing is greyed for want of one |
| Custom | can still be picked; a file keeps no effect program, so the board says it stays dark until one is uploaded |
| Firmware version | unknown, so the board says it shows the effects built into the app |
| Status lights | no real state, so "Preview" is the only way to show a condition |
| "On keyboard", Try-out lights | not offered, as Try out is not today |
| Saving | as today: the change is in the file |

### Saving

Nothing new to learn. Draft, Live, Undo and Review & send work as now, and the button that puts an effect on the keyboard keeps today's words ("Apply to the keyboard", "Add to the draft", "Apply to the layout"). It shows only when something changed. No second save bar.

### What moves

| Now | Becomes |
|---|---|
| RGB Overview tab | Lights and Brightness in the panel; its stack order is "Why it looks like this" |
| RGB Effects tab | All (effect, colours, speed); the rest under Advanced |
| Layer scenes tab | Key; copy, clear and limits under Advanced |
| Lighting rules tab | Status; built-in ones under Advanced |
| RGB Studio tab | stays, Experimental; also reached from Advanced |
| Key lighting tab in the key editor | stays; it opens Lights with that key |
| Key menu's colour swatches | stay |
| Sun button | stays for showing and hiding lights on Keys; its two RGB entries go |
| Live mode | unchanged |
| Layout properties: Details, Firmware options, Insights | unchanged |

The four RGB tabs go only in the last step, when all they do is under Lights. The other-half warning and the wake-layer note stay visible in the panel.

### Names

In the Friendly voice: Layer scenes → Layer colours; Lighting rules → Status lights; Overlay → Try-out lights; Overlay effect → Second effect on top; Layer below → No colour; scene cells → key lights. The RMK voice keeps its words.

### Rejected

- **Keys | Lights in the top bar, a panel on the right** (the second version): it rearranges an app that otherwise stays as it is.
- **Merged tab in Layout properties** (the first version): the window hides the board.
- **A live preview inside that window:** a second board beside the Keymap's, with its own selection and painting.

ADR 0016 removed a Lighting screen because people did not know the Overlay from the layers. Here there is one board, and try-out lights are under Advanced.

### To decide

1. The switch on the board and the panel under it (proposed)?
2. The second effect under Advanced, its name shown beside the effect when set (proposed)?
3. Plain lighting words in the Friendly voice only (proposed)?
4. RGB Studio: keep its tab while Experimental (proposed)?
5. The effect picker (§4) first, on today's RGB Effects tab (proposed)?
6. Background on Glove80 and Go60: hide it (proposed, after a check on a keyboard)?

Before building, try it on someone who does not know the app: colour a key, pick an effect, make a battery light. Not drawn yet: Paint, the status light editor, Advanced, keyboards without LEDs or effects.

## 4. Effect and second effect

### What the firmware does

Read in the pinned sources (rmk-palettefx `5f9c42d`, moergo-rmk `afe41c4`) and in the newest ones of 22 December 2026 (`d2ecc3e`, `fd562ce`).

- **Two slots, one list.** Both take any effect, the same one twice included. The first is always filled; the second may be None. No effect is barred from either.
- **Shared:** palette, brightness, speed, and on or off. Each effect's own settings belong to the effect, so twice the same effect shares them.
- **Mixing:** the top effect's strength on a key decides how much of the lower one shows there. Where it is dark, the lower one shows.
- **Moves on its own:** Gradient, Flow, Vortex, Sparkle, Ripple, Rain.
- **Answers typing:** Reactive, Crosshair, Tracer, Keyfall, Shockwave, Comet. Dark until a key is pressed, in either slot.
- **Custom** (RGB Studio's program) exists only in firmware built with `custom-effects`: the newest MoErgo build has it, the pinned one does not. It can fill either slot; on top, its opacity decides the mixing. It ignores the palette. With no program uploaded it is black in the first slot and invisible on top.
- **Background** is under the effect layer, which paints every LED, black included, even with effects off. So on these boards the background cannot be seen. Read from the code, not tried on a keyboard.

How much of the lower effect the top one hides, from running the newest effect code (`d2ecc3e`) with the Glove80 firmware's key positions, at its default speed. Typing is simulated at about five presses a second. Not measured on a keyboard.

| On top | Default palette (amber) | Range over all 16 palettes | Reading |
|---|---|---|---|
| Gradient, Flow, Vortex | 87 to 91% | about 25 to 98% | mostly hides the one below |
| Sparkle | 84% | 30 to 94% | mostly hides |
| Ripple | 96% | 8 to 99% | mostly hides |
| Rain | 5% | 5% | the one below stays clear |
| Reactive | 0% at rest, 34% typing | the same | shows around presses |
| Shockwave | 0% at rest, 17% typing | 6 to 18% | shows around presses |
| Crosshair, Tracer, Keyfall, Comet | 0% at rest, under 10% typing | under 10% | only around presses |

### The picker

- Names: **Effect** and **Second effect on top**.
- Cards that play, under **Moves on its own** and **Answers typing**; a name the app does not know goes under "Other". The rule is a pure function in `src/model/lighting/`.
- The effect is picked on All. The second effect and Custom are under Advanced. When a second effect is set, All reads "Flow + Reactive", so nothing is hidden.
- A warning when the second effect moves on its own, Rain excepted: with the default palette each of those hides most of what is below. How much depends on the palette, so it says "can". It never blocks.

```
 All                                 Advanced
   Effect          Flow + Reactive     Second effect on top
   Moves on its own                      [ None ] [ Flow ] [(•) Reactive ] …
     [Gradient] [(•)Flow] [Vortex]
     [Sparkle ] [Ripple ] [Rain  ]     ! Vortex can hide most of Flow.
   Answers typing
     [Reactive] [Crosshair] [Tracer]   Custom  (greyed)
     [Keyfall ] [Shockwave] [Comet ]     Not in this keyboard's firmware.
```

Done first, on today's RGB Effects tab, both slots stay on that tab; the move under Advanced comes with step 6.

Custom on firmware without it is greyed with that line and "Open RGB Studio"; the Studio says where the effect goes instead (on one layer's key lights, over both effects). With no program uploaded, Custom says "Nothing uploaded yet".

### Which covers which

Lowest first: each row covers the rows before it, only where it lights a key.

| Layer | What it is | Covers |
|---|---|---|
| Background | one colour for the board | nothing to see on Glove80 and Go60 |
| Effect | the first slot | the background, on every key |
| Second effect on top | the second slot | the effect, as strongly as it lights the key |
| Layer colours | key lights stored per layer, built-in ones included; only layers that are on | both effects on their keys (a dark key is a colour too) |
| Try-out lights | painted to look, never saved | layer colours |
| Status lights | lights tied to a condition: battery, connection, host lock keys | everything above on their keys, while the condition holds |
| Output indicator | which output is chosen, while a wake layer is on | its one key |

Brightness dims the sum; "Lights off" blanks it, except while a wake layer is on. The effects' own switch turns only the two effect slots dark.

### Open: the second effect stays None

Reported by the owner. Not reproduced: picking, Apply and reading back keep the second effect on the simulated Glove80 (Live, Draft with Send, and in Chrome), and neither firmware version refuses it. Needed to go on: what the keyboard does on picking one, and the Session diagnostics lighting line. That line does not report the second slot; adding it is part of step 9.

## 5. Steps

One commit each; the old places stay until the step that replaces them. Each is tested on an opened file with no keyboard as well as on a simulated one. Each updates its page in `docs/specs/ui/`; a new ADR comes with step 4.

| # | Step | Files | Tests |
|---|---|---|---|
| 1 | Plain names | `src/ui/terms-lighting.ts`, `src/ui/terms.ts` | `src/ui/rgb-names.click.test.tsx`, `src/ui/terms.test.ts` |
| 2 | Effect frames: the firmware's effect crate as WebAssembly, pinned to the firmware's revision, with its `program` feature for Custom. The flake pins a firmware without Custom, so move that pin first | `flake.nix`, `scripts/setup-session.sh`, CI's WASM release | golden frames against the crate |
| 3 | One pure function from state and time to each LED's colour | `src/model/lighting/compositor.ts` | `src/model/lighting/compositor.test.ts` |
| 4 | Keys \| Lights on the board, the true board, read-only, the previews and "On the keyboard now" | `src/ui/keymap/KeymapCenter.tsx`, `src/ui/canvas/keys.tsx` | `src/ui/keymap/KeymapCenter.click.test.tsx` |
| 5 | The panel under the board; a selected key, with Paint and Select | `src/ui/keymap/LayerLighting.tsx`, `src/ui/keymap/lightView.ts`, `src/ui/keymap/WhyLit.tsx` | `src/ui/keymap/LayerLighting.click.test.tsx`, `src/ui/keymap/WhyLit.click.test.tsx` |
| 6 | Lights, brightness, effect, colours, speed; Advanced with Try out and background | `src/ui/lighting/LightsPanel.tsx`, `src/ui/properties/EffectsSection.tsx`, `src/ui/properties/useEffectsDraft.ts` | `src/ui/properties/EffectsSection.click.test.tsx` |
| 7 | Layer colours and status lights in the panel | `src/ui/properties/LayerLightsSection.tsx`, `src/ui/properties/StatusLightsSection.tsx` | their click tests |
| 8 | Remove the four tabs and the sun button's two RGB entries; the Key lighting tab and every `openProperties` caller open Lights | `src/workbench/properties-tabs.ts`, `src/workbench/what-you-want.ts`, `src/ui/properties/StudioOutput.tsx`, `src/ui/keymap/LightsButton.tsx` | `src/ui/every-light-removed.click.test.tsx`, `tests/e2e/smoke.spec.ts` |
| 9 | The picker of §4: names, groups, warning, greyed Custom, the second slot in the diagnostics line. Needs none of steps 2 to 8 and can go first | `src/ui/properties/EffectGallery.tsx`, `src/ui/properties/EffectsSection.tsx`, a new effect-kinds rule in `src/model/lighting/`, `src/ui/terms-lighting.ts`, `src/workbench/lighting-report.ts` | `src/ui/properties/EffectsSection.click.test.tsx`, a test beside the new rule |
