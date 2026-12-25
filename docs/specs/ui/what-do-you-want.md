# What do you want to do?

## Purpose

A person who does not know where a feature lives says what they want ("swap two keys", "make the touchpad scroll", "home row mods", "change the lights") and gets the Flows and screens that do it, each one click away. As GLIDE's (`dev/ui/quickTips.js`, `dev/ui/tipSearch.js`, its `CommandPaletteModal`). It changes nothing itself: a Flow still runs from its own page, a screen still edits as it does.

## Diagram

```
top bar:  … [Open▾] [Save▾] [↶][↷] [What do you want to do?]          …

+--------------------------------------------------------------+
| 🔍 make the touchpad scroll                                ×  |
| HOW DO I…                                                    |
| Set up Left touchpad                         Left touchpad →  |
| Choose what moving your finger does: …                        |
+--------------------------------------------------------------+
```

## Parts

| Part | Files |
|---|---|
| The button, after Undo and Redo: always the question in words, with no icon, because it is not a search but the way to a feature for who does not know its name. On a phone, the first item of the ⋮ menu | `src/ui/want/WhatYouWantButton.tsx`, `src/ui/TopBar.tsx`, `src/ui/PhoneTools.tsx` |
| The window: the search box, before a search the intro and every place this keyboard offers, while searching the Flows and the places that match, best first; a row opens a Flow in the Flows window, a screen, a Properties tab or a touchpad's window | `src/ui/want/WhatYouWantWindow.tsx`, `store.ts`, `openFlow` in `src/ui/flows/store.ts` |
| What is found and where it goes: the Flows offered for this keyboard that it can run, and the places (a screen of `src/ui/shared/areas.ts`, a Properties tab, a touchpad) with GLIDE-style intent words, only where offered | `src/workbench/what-you-want.ts`, `src/workbench/properties-tabs.ts` |
| The search: whole words, plurals as singular, filler left out, the word being typed as a prefix, keywords over titles, phrases over words, far-behind answers dropped | `src/model/intent-search.ts` |
| The words, both voices | `src/ui/shared/terms-want.ts` |

## States

- **Before a search:** the intro and every place offered, in a fixed order; no Flows (the Flows window browses them).
- **Searching:** Flows Automations, then How do I…; a group with nothing is not shown.
- **Nothing found:** one line, with the Flows window as the other way.
- **What the keyboard cannot do:** not offered at all. A Flow for another keyboard or one it cannot run, a section it lacks (a file has no This keyboard tab), lights without their capability, a touchpad without `pointing`, Bluetooth without the `bluetooth` capability.

## What GLIDE has that is not here

GLIDE's search also finds the layout's own behaviors by name; GLIDE4RMK's Behavior Library and All your behaviors list them. GLIDE's tips for special characters (a layout's language) and custom code have nothing to open here, and its how-to videos are GLIDE's own, so those tips are not ported.

## Messages

All terms (`src/ui/shared/terms-want.ts`, and `flows.title`, `properties.title` in `src/ui/shared/terms.ts`): GLIDE's placeholder and intro; each place's title and line in both voices, the RMK voice naming the firmware's word (morse, fork, BLE).

## Tests

`src/ui/want/what-you-want.click.test.tsx` (intents typed and their results opened: a touchpad's window, the home-row mods Flow, Combos, the Lights panel; nothing for a keyboard without them), `src/workbench/what-you-want.test.ts`, `src/model/intent-search.test.ts`; `src/ui/every-screen.test.tsx`.
