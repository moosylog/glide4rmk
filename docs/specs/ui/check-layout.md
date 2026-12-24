# Guard window

## Purpose

What GLIDE4RMK Guard finds, on demand. Guard itself acts as changes are made (ADR 0011): no layout change gets past it, and each is one Undo step (`src/workbench/one-gate.test.ts`).

One list of everything that looks wrong in what you want (`state.want`) — broken references (Guard's rules), unreachable layers, keys that send nothing, combo problems, unused or non-firing behaviors, and saved-file round-trip issues (`src/config/saved-check.ts`) — each with a one-click jump to the layer, key, encoder, combo, or behavior editor.

## Diagram

```
Top bar, right:  [⚙]  [🛡 Guard (4)]  [📦 Flows]

Guard window
+---------------------------------------------------------------+
| 🛡 GLIDE4RMK Guard                         [Friendly | RMK] × |
| (1 error) (2 warnings) (1 cleanup)                            |
| [All (4)] [Errors (1)] [Warnings (2)] [Cleanup (1)]           |
+---------------------------------------------------------------+
| Nothing changes unless you press Fix. The other buttons...    |
|                                                               |
| [Fix automatically (1)]                                       |
| Fix these first                                             2 |
| A key, layer or behavior here cannot work as set.             |
|  BROKEN REFERENCES                                          1 |
|   ⚠ Base · Left hand · row 1, col 1 points at missing Layer 9 |
|                                                  [Go to key ›]|
|  UNREACHABLE LAYERS                                         1 |
|   ⚠ Upper cannot be reached                                   |
|                                                [Go to layer ›]|
| Worth a look                                                1 |
|  KEYS THAT SEND NOTHING                                     1 |
|   ⚠ Base · Left hand · row 1, col 1 is transparent on Base    |
| Tidy up                                                     1 |
|  UNUSED & INACTIVE BEHAVIORS                                1 |
|   • Morse 0 is not used                        [Edit morse ›] |
+---------------------------------------------------------------+
| [Check file save]                                     [Close] |
+---------------------------------------------------------------+
```

## Parts

| Part | Files |
|---|---|
| Pure check engine: graph, usage, keys, combos, behaviors, file integrity | `src/workbench/layout-check.ts`, `layout-check-keys.ts`, `layout-check-types.ts` |
| Saved-file round-trip check (`config/saved-check.ts`) | `src/workbench/layout-check-saved.ts` |
| Window open state (resets on workbench end, ADR 0024) | `src/ui/check/store.ts` |
| Urgency grouping (`urgency.ts`) | `src/ui/check/urgency.ts` |
| Two-voice wording and physical key / behavior naming | `src/ui/check/format.ts`, `src/ui/shared/terms-check.ts` |
| Fixes, duplicate names and a note's signature | `src/workbench/layout-check-fixes.ts`, `src/operations/fixes.ts` |
| Hidden notes | `src/ui/check/useGuardReport.ts` |
| Modal window, severity filter, list by urgency then mechanism, one-click navigation | `src/ui/check/CheckLayoutWindow.tsx` |
| Top bar button with live severity icon and finding count | `src/ui/TopBar.tsx` |

## States

- **Clean layout:** top bar button shows a green shield with no badge; the window shows "Everything looks good: no problems found."
- **Urgency:** findings sit under "Fix these first" (errors), "Worth a look" (warnings) and "Tidy up" (cleanup), each with a one-line lead; the mechanism groups (broken references, layers, keys, combos, behaviors, file) sit inside each. One line at the top says nothing changes unless Fix is pressed.
- **Findings present:** top bar button shows a count badge coloured by highest severity (danger for errors, warn for warnings, mute for cleanup). When findings span more than one severity, a filter strip switches between All, Errors (Friendly: Broken), Warnings, and Cleanup.
- **Fix automatically:** shown when some findings can be put right without guessing, so no fix changes what a key does: a key or knob direction that only points at nothing is emptied, a combo that repeats another exactly is taken out, and the second thing of a name gets a number. All of them are one change (`fix_layout`), judged by Guard and one Undo step. A log on top says what was fixed until OK or the window closes.
- **Don't warn me about this:** on warnings and cleanup notes, never on errors. The note is hidden for this layout in this browser (`rynk:guard-dismissed`) and comes back when what it is about changes; a line says how many are hidden and shows them again. The badge, the phone menu and Key details leave hidden notes out.
- **File check:** on boards with layout file formats and complete reads, "Check file save" (Friendly: "Check saved file") renders the layout in the board's main format and runs `checkSaved` (`src/config/saved-check.ts`), reporting either a clean read-back line or a `file` finding with the differences.
- **Navigation:** clicking a finding's action switches to `keymap` and selects the affected layer, key, encoder, or combo (Focus Mode), or opens the behavior editor on the affected slot, and closes the window.

## What adapts

- Matrix holes absent from `bundle.model.keys` are skipped when checking keys.
- "Check file save" appears only when the board has registered document tools and no incomplete reads.
- Every category heading, finding sentence, behavior kind, and jump label follows the active voice (`Friendly` | `RMK`) via `WordingPill` and `src/ui/shared/terms-check.ts`.

## Tests

`src/workbench/layout-check.test.ts`, `src/ui/check/CheckLayoutWindow.test.tsx`, `src/ui/check/CheckLayoutWindow.click.test.tsx`, `src/ui/wording-screens.test.tsx`.

An unreached layer with nothing on it is one still being made: a cleanup finding, not a warning, and its row in the side panel says in grey "Not on a key yet. Pick a key, then On press → Layer."
