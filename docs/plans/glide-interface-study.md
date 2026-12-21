# GLIDE's interface, studied

GLIDE (ZMK) and GLIDE4RMK (RMK) do the same job on many screens. This page says where GLIDE reads or looks better, what to take, and what has to stay RMK's. It lists only what is left; each gap is a todo item (`docs/todo.md`, "GLIDE parity"). GLIDE's screens are in `moosylog/glide-src`: `docs/specs/ui/*.md`, `docs/STYLE-GUIDE.md`, `dev/ui/`. Read so far: the behavior editors in full, the specs of the other screens. What was not read is named in each section.

## The example: Mod-Morph and Fork

Both are "a key that sends one thing normally and another while a modifier is held".

| | GLIDE's Mod-Morph editor | GLIDE4RMK's Fork editor |
|---|---|---|
| Layout | Two panes in one window. Left: cards (the behavior, "Normally", "With Shift held"), a grip to swap the two. Right: the selected card's editor. | The same window and cards (`EditorShell`): "Key", "Normally", "With Shift held" (the "Becomes" card once a modifier is chosen), "More conditions". Above the right pane, a summary and one sentence. |
| First thing you see | A summary card: "Normally Esc, with Shift ~" and "Used on 3 keys"; a description field; one paragraph saying what a mod-morph is. | A summary line ("Normally Esc, with Shift ~"), "Used on 3 keys" (the keys that send the fork's trigger) and a description field; the sentence "When you press [key] with [Shift] held, it sends [this], otherwise [that]"; one paragraph saying what a conditional key is. |
| Modifiers | Four big buttons (Shift, Ctrl, Alt, Cmd/Win/Super as the OS names it), either side; "Left or right only" shows eight. "It switches when any of these is held." | Four chips in the sentence; a click goes round off, either side, left only, right only ("Left Shift"). The toggles are also in "More conditions" under "While any of these". |
| What happens to the modifier | "Keep the modifier held?" as one chip per held modifier, red "used up" or blue "passed on", and a line: used up (usual): the computer gets only the new key; passed on: it gets the modifier too, like Shift+A. | One chip per held modifier under the sentence, "Shift · used up" or "Shift · passed on", with the same line in "More conditions" above the "Keep held" grid. |
| Pictures | Cards show what a key sends in words. | Cards and the sentence also show it as a key face (`ActionCap`). |
| Mistake | A red line in the footer: "Pick at least one modifier." Apply is disabled. | The same place: "Pick the key it changes", "Pick what it becomes", "Pick what makes it change". |
| Empty | A new mod-morph is two `&none` cases and Shift; it can be applied once a modifier is set. | A new fork needs three picks first. |
| Code view | Visual / DTS switch in the header (ZMK voice). | None: RMK has no devicetree. |

The words:

| Part | GLIDE Friendly / ZMK | GLIDE4RMK Friendly / RMK |
|---|---|---|
| The behavior | Modifier Swap / Mod-Morph | Conditional key / Fork |
| What it sends normally | Normally / `bindings[0]` | Normally / Negative output |
| What it sends with the modifier | With Shift held / `bindings[1] (with Shift)` | Becomes / Positive output |
| The modifiers | Which modifiers switch it / `mods` | While any of these / Match any |
| Keeping them | Keep the modifier held? / `keep-mods` | Keep held / Kept modifiers |
| The key it acts on | none: the behavior is put on a key | Key / Trigger |

What RMK really does differently, and so stays: a fork has its own trigger key (a mod-morph is put on a key, so it has none), and its condition is "match any" and "match none" over modifiers, LED states and mouse buttons, not only modifiers. So "While any of these" and "Unless any of these" stay (GLIDE's "Which modifiers switch it" would be wrong for an LED). Everything else in GLIDE's editor can be taken.

## The other screens

Each: what GLIDE does that GLIDE4RMK does not, the words to take, the smallest change.

**Behavior library lists and All your behaviors.** Already a close port (parity: no GLIDE change since). Nothing to take except the Fork editor above.

**Hold-tap.** GLIDE's hold-tap builder (`dev/ui/holdTapBuilders.jsx`, with the inputs of `dev/ui/builderInputs.jsx`) and RMK's tap pattern (`MorseEditor.tsx`) and tap-timing profile (`ProfileEditor.tsx`) share the timing and the "which keys can make it a hold" board; they differ in what is chosen.

What stays RMK's: GLIDE's hold-tap is a behavior that says what kind of thing a key supplies for the hold and the tap (a key, a layer, one of your behaviors, nothing), so its two cards pick a kind. An RMK tap pattern carries its own actions, one card per pattern of taps and holds, and a profile is timing and keys only, so those cards have no counterpart. GLIDE's "tap or hold first" flavors are RMK's decision modes. The key board (`HoldTriggerKeys.tsx`) already does what GLIDE's mini keyboard does, and does more (the other hand in one click). The name is checked in the shell in both. GLIDE's description field has no RMK counterpart: the name is what the keyboard keeps.

What to take:
- A line of help under each timing field, and the decision mode as buttons with a line each, as GLIDE does for flavors. Ours are bare rows and a select.
- The few settings people change (the mode, the hold time) first and the rest under "More settings". Ours lists all ten rows.
- A line saying what a number may be, red when it is out of range, which blocks Apply. Ours limits the field to 0 to 5000 and says nothing.
- "Used on N keys" on the tap pattern and the profile, as the Fork editor already shows.

Not read: GLIDE's hold-tap spec in `docs/specs/ui/behaviors.md`; the comparison is of the code.

**Key editor and its tabs.** Parity says GLIDE changed nothing since the port. The picker's groups and quick links are in `PickKey.tsx`. Not compared tile by tile.

**Check my layout.** GLIDE groups findings by what to do: "Fix these first" (what MoErgo would refuse), "Worth a look", "Tidy up", each with a one-line lead and a consequence-first text, "Show me" on each, "Don't warn me about this" on a note, one button to fix all that can be fixed and a log of what was fixed (its spec in glide-src, Check my layout). GLIDE4RMK groups by urgency (the three headings, each with a lead) and, inside each, by mechanism ("Broken references", "Unreachable layers", "Keys that send nothing", "Unused and inactive behaviors") with Errors, Warnings and Cleanup filters, and a "Go to" button. The words to take: the three urgency headings and the one-line lead "Nothing here changes your file unless you press a fix button". Limits: RMK has no Layout Editor to be refused by; its "fix" is only what needs no guessing. The urgency headings above the mechanism groups are in, in both voices.

**Layout properties.** GLIDE edits the whole window as one draft: a dot on each changed section, "Changes are not applied yet", one Apply that is one undo step, and on leaving "Keep editing / Discard changes / Apply and close" (its spec, Layout properties). GLIDE4RMK's window keeps no draft of its own (ADR 0015: each tab saves as it does elsewhere; one Apply waits for one history, ADR 0013). What each tab does:
- Details: the name takes effect on Enter or leaving the field and only renames the file the layout is saved under; it is not a change to the keyboard, so nothing is pending. Convert closes the window and opens its own report first.
- Firmware options: a draft of its own with "Unsaved changes", Save timings and Reset. The tab list shows a dot while timings are unsaved, and switching tab or closing the window asks (Keep editing / Discard / Save timings).
- The lighting tabs and RGB Studio: edits go into the workbench draft (or straight to the keyboard in Live), which the top bar shows as a count with Review & send and Discard, and closing the page asks. Nothing is lost on leaving the window.
- Insights shows the keyboard; nothing to apply.
GLIDE's single Apply and its per-window leave prompt are not taken: the workbench draft already covers the same ground for everything but the timings.

**Canvas, side panel, top bar.** GLIDE4RMK has the hover card, clipboard bar, the layer and combo lists and the Check and Print buttons. The ledger commits of these rows (`canvas`, `top-bar`, `side-panel`, `layout-properties`) are not in the shallow clone of glide-src, so what GLIDE changed lately is not known (a todo item).

**Print.** GLIDE's dialog (layers per page, paper, direction, colours, a preview) is todo 89; not repeated here.

**Style.** GLIDE's STYLE-GUIDE rules on messages (consequence first, keys by place, never numbers) are already in GLIDE4RMK's own.

## Not about the interface

- `scripts/glide-since.sh` needs `git -C ../glide-src fetch --depth=3000 origin main` for four rows to work.
