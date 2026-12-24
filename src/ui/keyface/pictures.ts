// GLIDE's key pictures by set, for the Appearance tab's picker. Pure.

import { DECORATION_ICON_DATA } from "./keyIconData";

const IDS = Object.keys(DECORATION_ICON_DATA).sort();

/** GLIDE's sets in its order, by the start of a picture's id; the last takes the rest. */
const SETS = [
  { name: "Font Awesome", prefix: "fa-" },
  { name: "Tabler", prefix: "tb-" },
  { name: "Game icons", prefix: "gi-" },
  { name: "Other", prefix: "" },
];

/** The sets with the pictures whose id has every word of `query`; an empty set is left out. */
export function pictureSets(query: string): { name: string; ids: string[] }[] {
  const words = query.toLowerCase().split(/[\s-]+/).filter(Boolean);
  const setOf = (id: string) => SETS.find(({ prefix }) => id.startsWith(prefix))!;
  const found = IDS.filter((id) => words.every((word) => id.includes(word)));
  return SETS.map((set) => ({ name: set.name, ids: found.filter((id) => setOf(id) === set) })).filter((set) => set.ids.length > 0);
}
