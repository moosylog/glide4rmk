# 0108. A phone keeps Undo and Save in view, the rest in one menu

**Status:** Accepted

At 390 px the top bar's tools scrolled sideways, so most were out of sight, and the board scrolled away while a key was picked lower down.

- On a phone the bar shows the layer button, Undo, Save, a ⋮ menu and the connection chip (with Review & send). The menu is the same row menu the ▾ buttons use, and lists everything else (`src/ui/PhoneTools.tsx`).
- Below the wide layout, the board is pinned to the top of the scrolling page when the window is at least 700 px tall. A shorter window (a phone held sideways) scrolls it as before: pinned, it would leave the editor almost no room.
- The keys are not made bigger: that would need another layout of the screen.
