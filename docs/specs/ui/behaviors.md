# Behaviors

## Purpose

The behaviors RMK keeps in numbered slots (macros, tap patterns, forks, tap-hold profiles) with names beside them, where each is used, and one editor for each (ADR 0020). Most people never need it: a key's hold or double tap is set in the key editor.

## Diagram

```
Side panel                                  All your behaviors (a section)
+--------------------------------------+    +-----------------------------------------------+
| BEHAVIOR LIBRARY   2 not used      > |    | [Everything | Not used | In use]  search  pill |
+--------------------------------------+    | Kind ▾   Sort by usage                        |
| hint for newcomers                   |    | ▸ Macro    Email sig      3×        ⋮         |
| [ All your behaviors   2 not used ]  |    | ▸ Tap pat. Shift dance    not used  ⋮         |
| [Macros][Tap patterns][Forks][…]     |    | [Select all not used (2)] [Delete 2 not used] |
| [ + Create ]  [ Paste ]  search      |    +-----------------------------------------------+
| row: name   3×   ⋮                   |
+--------------------------------------+    Editor window: name, description, the kind's
                                            fields, one picker (BehaviorPicker),
                                            Add to the draft (or Apply to the keyboard)/Cancel
```

## Parts

| Part | Files |
|---|---|
| Library in the side panel: entry row, kind tabs, Create, Paste, search, rows | `src/ui/behaviors/BehaviorLibrary.tsx`, `BehaviorRows.tsx`, `BehaviorRow.tsx` |
| All your behaviors: filters, search, kinds, sort, rows that open to their uses, select and delete the unused, Copy and Paste | `src/ui/behaviors/AllBehaviors.tsx`, `AllBehaviorsRow.tsx`, `all-behaviors.ts` |
| A kind's list (Profiles with the default profile's row) | `src/ui/behaviors/KindList.tsx`, `profile-default` |
| The editor shell and each kind's editor; one picker | `src/ui/behaviors/editor/` (`EditorShell.tsx`, `EditorHeader.tsx`, `EditorCards.tsx`, `KindIcon.tsx`, `BehaviorPicker.tsx`, `MacroEditor.tsx`, `MorseEditor.tsx`, `ForkEditor.tsx`, `ForkHeld.tsx`, `morse-words.ts`, `parts.tsx`, `ProfileEditor.tsx`, `HoldTriggerKeys.tsx`) |
| Rows built from the usage report | `src/workbench/behavior-rows.ts` (which rows, how used, what they store; `behaviorRowsInputOf` for callers without a screen), worded by `src/ui/behaviors/library.ts` |
| Behavior details window (Friendly, RMK, JSON) | `src/ui/details/RowDetails.tsx` (`BehaviorDetails`, `behavior-details`), `src/workbench/row-reports.ts`, `row-reports-file.ts` |
| Names and descriptions kept per keyboard | `src/workbench/keeping.ts` (ADR 0072), `src/model/behavior-labels.ts` |

## The editor window

GLIDE's (`EditorShell`). The head has the kind's icon, "Your name for this …" (in plain words the firmware's own word follows) over the name on a line, and under it which one it is. The left column is "Actions" with the wording pill: the behavior's own card (its kind in small capitals), kept in sight, then its parts, patterns or outputs indented on a tree line, each with a small label over what it does; cards that can swap have a grip. The selected card's editor is on the right. On a phone the cards come first and a card opens full screen, with Back and the card's name in the head.

## The mini picker

`BehaviorPicker` is GLIDE's small picker: what it sends now in a box, then Pick Key `compact` as one panel: modifier chips, what a chip does, search, the layers with how they switch, your behaviors, then the keys ("Show all keys…" for the rest). On a desktop its search box takes the focus as it opens and when another part is picked (not on a phone or touch screen, where that would raise the keyboard). It grows with what is in it and the editor's pane scrolls. A search lists keys first, so "a" + Enter is A.

## States

- **Used, not used, used only by unused ones**, from one answer (`slotUses`, ADR 0053), so a row's count and its verdict agree.
- **An open tap pattern or timing profile** says on how many keys it is used (`usedOnKeys`, `morseUses` and `profileUses` in `model/key-slots.ts`): a tap pattern on its first card, a timing profile on its card.
- **Hovering a row** lights the keys that use it on the layer shown.
- **A kind the firmware lacks** has no tab or section.

## Actions and messages

- Filters: "Everything", "Not used", "In use". Usage words from `src/ui/shared/terms.ts`: "{count}×", "not used", "only unused use it" (RMK) / "used only by unused ones" (Friendly), "Select all not used ({count})", "Delete {count} not used".
- Row menus in the Behavior Library, each kind's list and All your behaviors offer "Show details…", opening the read-only Friendly, RMK and JSON details window for that macro, tap pattern, fork or profile.
- The fork editor is made as GLIDE's Modifier Swap, which is also its name in plain words ("Modifier Swap"; RMK's voice says Fork). Its cards: what it does in one line with the number of keys it is used on (its editor: the description), "Which key" (a fork keeps its own trigger: it changes every key that sends it), "Normally", and "With Shift held" (used up or passed on); the last two swap by dragging. The "With … held" editor has four wide modifier buttons in GLIDE's order, Shift first ("Left or right only" shows the eight sides), "Keep the modifier held?" with one pill per held modifier, the mini picker, and "More settings" for the rest a fork matches (LEDs, mouse buttons, "Unless any of these", every kept modifier). A new one starts with Shift on and on no key; picking "Which key" also fills in "Normally", until that is set to something else.
- The tap pattern editor is made as GLIDE's Multi-Tap. Its cards: the pattern in one line ("Single tap: Esc · Hold: Lower", with the number of keys it is used on; its editor: the description and the timing), then one per pattern, named in words ("Single tap", "Hold", "Tap, then hold"), and "Add a pattern (up to N)". It opens on the first pattern, whose editor has its taps and holds, "{pattern} sends" and the mini picker.
- The tap timing editor is made as GLIDE's Tap or Hold. Its one card says what it sets ("Same as the keyboard default" when nothing; RMK's voice says "inherits global defaults"); its editor has the description, a box with the hold time and the decision mode as wide buttons (plain words explain only the chosen one, RMK's voice lists all), and "More settings" with the other times, the switches and, on a keyboard that keeps them, the keys that can make it a hold. A name need not be typed: a new one is filled in as "Tap timing 0" (its number), a cleared one keeps the name it had.
- A tap pattern's timing has the same fields, with "Next tap within" beside the hold time.
- Every edit is an operation (`add_behavior`, `update_behavior`, `rename_behavior`, `delete_behavior`, `delete_unused_behaviors`, `paste_behaviors`): one Undo step, judged by Guard. Deleting what is still used asks first, with Guard's label and Show me.

## What adapts

The kinds come from the capabilities `behaviors.macros`, `.morse`, `.forks`, `.profiles`; hold-trigger keys from `behaviors.profiles.holdTriggers` (without it More settings, and the board default's window, say this firmware has none); the words from the voice (Morse / Tap patterns, Forks / Modifier Swap, Profiles / Tap timing).

## Tests

`src/ui/behaviors/AllBehaviors.test.tsx`, `BehaviorLibrary.test.tsx`, `BehaviorRows.test.tsx`, `KindList.click.test.tsx`, `usage.click.test.tsx`, `library.test.ts`, `all-behaviors.test.ts`, `hoveredBehavior.test.ts`; `src/ui/details/RowDetails.test.tsx`, `RowDetails.click.test.tsx`; `src/ui/behaviors/editor/editors.test.tsx` and the editors' `*.click.test.tsx`.
