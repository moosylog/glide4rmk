# 0113. One list of tabs under the board

**Status:** Accepted

## Context

Lights sat behind a second switch, "Keys | Lights", beside the board, with its own three tabs. People did not find them.

## Decision

- One list: Pick Key, Switch Layer, Other Behaviors, a line, Key appearance, RGB effects, RGB keys, RGB status keys. Before the line is what a key does, after it how the keyboard looks.
- The "Keys | Lights" switch is gone. Opening a light tab shows its lights on the board (ADR 0112); a key tab shows none.
- The lights on/off and brightness card, and "Dark caps | Light caps", show with the light tabs only.
- Below the board on a wide screen the list is a column left of the tab's content, the width and buttons as before. There is no scrollbar: where the panel is lower than the list, a triangle at the top or bottom says there are more and moves to them. The panel starts as high as the list measures (it differs with the fonts), so all seven show where the window has the room. Stacked (a phone, or the editor beside the board) the tabs are rows over the content; the tabs after the line wrap under those before it.
- A click on a tab keeps that tab, a key chosen or not.
- On RGB effects a click on a key is a key press for the effects and chooses nothing.

## Alternatives

- A row over the content on a wide screen: the menu stays a column.
- A panel never lower than the list: on a low window the keyboard gets very small.
- A scrollbar in the column: it looks like the page's.

## Consequences

On a board with lights the panel starts taller and the keyboard is drawn smaller; in a low panel some tabs are a click away.

## Kept true by

`src/ui/lighting/LightsEditor.click.test.tsx`, `src/ui/every-screen.test.tsx`
