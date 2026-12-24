# 0097. Your own themes

**Status:** Accepted

**History:** Accepted. Builds on ADR 0014 (themes are data: twelve main colours, every other token worked out); takes the idea of GLIDE's theme editor (`moosylog/glide-src`: `dev/ui/themeEditor.jsx`).

## Context

The six themes are fixed. Anyone who wants their own colours had no way to make them, and a hand-picked set of colours can easily be unreadable.

## Decision

- **A theme the person makes is the same kind of thing as a built-in one:** a name, a scheme (dark or light) and the twelve main colours. `themes.ts` works out every other token from them, with the built-in themes' pins left out. Their ids are `custom-<n>`; `ThemeId` is a string, `BuiltInThemeId` the six.
- **They are kept in this browser** with the other settings (`ui/theme/custom.ts`, key `rynk:custom-themes`), never written to a keyboard or a layout file. An entry that is not a whole theme is dropped when read. Registering them with `themes.ts` happens as they load and change, so choosing, wearing (`<html data-theme>`) and the page's CSS block treat them like the built-in ones. "Reset settings to default" puts the built-in default back on; it keeps the themes people made.
- **The editor is in Settings → Look** (`ui/theme/ThemeEditor.tsx`): start from a copy of the worn theme, change the twelve colours, name it, and save, which wears it. Undo and Redo walk through the draft (`ui/theme/editor.ts`; changing one colour again and again is one step). Nothing is kept until Save.
- **Contrast warnings use the pairs the tests hold every built-in theme to** (`ui/theme/checks.ts`): the draft's own tokens are tested, and each pair that falls short is said in words with its ratio. A warning does not stop Save.
- **The pressed colour of a button** is derived so that the button's text still reads on it, which the built-in themes already did.

## Alternatives

- Free-form CSS tokens per theme: more power, and no way to promise that every token is set and readable.
- Block Save while a pair falls short: a deliberate low-contrast theme is the person's call; the warning says where it is hard to read.

## Consequences

- A new token still needs a value in `themeTokens` only; custom themes get it with no edit.
- The theme the person wears can be one that is not there on another browser; an unknown id falls back to Default Dark.

## Kept true by

`src/ui/shared/theme/custom.test.ts`, `src/ui/shared/theme/editor.test.ts`, `src/ui/shared/theme/ThemeEditor.click.test.tsx`, `src/ui/shared/theme/themes.test.ts`
