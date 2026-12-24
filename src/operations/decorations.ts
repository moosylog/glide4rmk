// Key decorations as an operation (ADR 0094): the colours, label, picture and note
// a key is given, kept in the layout and never sent to the keyboard, so the image comes
// back as it went in and only the layout's notes change. A Flow sets them here. Pure.

import { cleanDecoration, decorationAt, noDecorations, withDecoration, type KeyDecoration } from "../model/decorations";
import { about, flag, list, object, optional, text, type Infer } from "../model/schema";
import { offsetOf, PLACE } from "./keys";
import { failed, type Operation } from "./types";

const DECORATED_KEY = object({
  ...PLACE,
  background: optional(about(text(), "The cap's color as CSS, `#rrggbb`; an empty text takes the color off.")),
  color: optional(about(text(), "The text color on the cap as CSS, `#rrggbb`; an empty text takes it off.")),
  label: optional(about(text(), "Text drawn on the cap in place of what the key does; an empty text takes it off.")),
  icon: optional(about(text(), "A picture's name as GLIDE writes it, such as fa-copy; an empty text takes it off.")),
  description: optional(about(text(), "A note about the key; an empty text takes it off.")),
  clear: optional(about(flag(), "True: take the whole decoration off first, then set what is given.")),
});
type DecoratedKey = Infer<typeof DECORATED_KEY>;

/** The key's decoration with what the call gives laid over it. */
function decorated(old: KeyDecoration | undefined, { background, color, label, icon, description, clear }: DecoratedKey): KeyDecoration | undefined {
  const merged: Record<string, string | undefined> = { ...(clear ? {} : old) };
  for (const [field, value] of Object.entries({ background, color, label, icon, description })) if (value !== undefined) merged[field] = value;
  return cleanDecoration(merged);
}

export const setKeyDecorations: Operation<{ keys: readonly DecoratedKey[] }> = {
  name: "set_key_decorations",
  description:
    "Gives keys colors, a label, a picture or a note, as one change; what a key already has stays unless it is given again (an empty text, or clear, takes it off). They are kept in the layout file, not on the keyboard.",
  input: object({ keys: about(list(DECORATED_KEY), "The keys by layer, row and column, and what each is given.") }),
  run(image, input, facts) {
    let decorations = facts.decorations ?? noDecorations;
    for (const key of input.keys) {
      const offset = offsetOf(image, facts.cols, key);
      if (typeof offset === "string") return failed(offset);
      decorations = withDecoration(decorations, key.layer, offset, decorated(decorationAt(decorations, key.layer, offset), key));
    }
    return { ok: true, image, decorations };
  },
};
