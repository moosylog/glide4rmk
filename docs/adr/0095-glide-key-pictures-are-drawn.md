# 0095. GLIDE's key pictures are drawn

**Status:** Accepted

**History:** Amended: GLIDE's picker dialog replaces the search field. Follows ADR 0094 (a key's colour, label and picture are a layout note), which kept GLIDE's `fa-…` picture names but drew only the key faces' own set; ADR 0014 (key faces).

## Context

GLIDE writes a key's picture as an id such as `fa-angle-double-up`, `tb-bell` or `moergo`. The key faces drew only their own 40 pictures (`keyIconData.ts`), so most pictures of an imported layout were kept in the file and not drawn, and the Appearance tab had no way to choose one.

## Decision

- **GLIDE's whole picture set is data in the app.** `ui/keyface/decorationIcons.json` holds GLIDE's 196 pictures (`assets/decoration-icons`, Font Awesome Free, Tabler, game-icons.net and others; their licences apply) in the shape the key faces already draw: a viewBox, the paint attributes, the paths. Same ids as GLIDE, so a layout file round-trips unchanged. Nothing is fetched at run time, and nothing is user input.
- **One lookup, `iconData(name)`** (`keyIconData.ts`): the key faces' own pictures first, GLIDE's after. `FaceRow`, the legend layout and `decorFor` use it; `hasPicture` says whether a name has a picture. A name with none stays in the file and shows the key's own legend.
- **The Appearance tab picks them in GLIDE's dialog** (`ui/keymap/IconPicker.tsx`): every picture by set with counts, a search by the words of its id (`pictureSets`, `ui/keyface/pictures.ts`), and "No icon".

## Alternatives

- Fetch GLIDE's `icons.json` at run time: needs network and a stamped URL, and print and PNG would wait on it.
- Map `fa-` names to the 40 own pictures: most names have no match.

## Consequences

- The app carries about 120 KB more data; every picture draws in the key's text colour, so it reads on any key colour.
- A new picture from GLIDE is a new entry in the JSON, never a rename.

## Kept true by

`src/ui/shared/keyface/decorationIcons.test.ts`, `src/ui/keymap/KeyAppearance.click.test.tsx`
