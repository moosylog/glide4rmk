# 0113. One list of tabs under the board

**Status:** Accepted

**History:** Amended: new tab names, three headed groups, Appearance last. Amended: shorter names, so the column reads at a glance.

## Context

Lights sat behind a second switch, "Keys | Lights", beside the board, with its own three tabs. People did not find them.

## Decision

- One list in three headed groups (Friendly / RMK voice):
  - **On press / Keymap**: Key / Keycode, Layer, Actions / Behaviors.
  - **Lights / RGB**: Effects, Colors / Per key, Status / Indicators.
  - **App only / Editor only**: Appearance ('Decorations' in RMK wording, as GLIDE).
- Every name and heading is a term (`src/ui/terms-keymap.ts`, `terms-lighting.ts`), and a message that names a tab uses the same words. A group with no tab is not shown: a keyboard without lights has no Lights heading.
- The names are short because the heading says what they belong to; a message that points to a tab names both (Lights → Status).
- The heading says that Appearance stays on the screen, so the tab has no line of its own saying so.
- The "Keys | Lights" switch is gone. Opening a light tab shows its lights on the board (ADR 0112); a key tab shows none.
- The lights on/off and brightness card, and "Dark caps | Light caps", show with the light tabs only.
- Below the board on a wide screen the list is a column left of the tab's content, the width as before, with short buttons and each heading over its group, so headings and tabs show in a 1280 × 860 window. There is no scrollbar: where the panel is lower than the list, a triangle at the top or bottom says there are more and moves to them. The panel starts as high as the list measures (it differs with the fonts), so all seven show where the window has the room. Stacked (a phone, or the editor beside the board) each group is a row over the content, its heading at the left. On a phone the light tabs' card is small (the switch and brightness in one row, less room round them), so every row shows at 390 × 844.
- A click on a tab keeps that tab, a key chosen or not.
- On RGB effects a click on a key is a key press for the effects and chooses nothing.

## Alternatives

- A row over the content on a wide screen: the menu stays a column.
- New names without headings: the screen's colors and the lights still read as one list.
- Merging Colors and Status into one tab: two light editors to merge before anyone has shown that people confuse them.
- The lights switch on the Lights heading: it stays on its card with the brightness.
- A panel never lower than the list: on a low window the keyboard gets very small.
- A scrollbar in the column: it looks like the page's.

## Consequences

On a board with lights the panel starts taller and the keyboard is drawn smaller; in a low panel some tabs are a click away.

## Kept true by

`src/ui/lighting/LightsEditor.click.test.tsx`, `src/ui/every-screen.test.tsx`
