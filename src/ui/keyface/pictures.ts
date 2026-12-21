// Finding a key picture by what its name contains (the Appearance tab's picker). Pure.

import { DECORATION_ICON_DATA } from "./keyIconData";

const IDS = Object.keys(DECORATION_ICON_DATA).sort();

/** Up to `limit` of GLIDE's picture ids that contain `query` (case aside): those that end or start with it first. */
export function searchPictures(query: string, limit: number): string[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const rank = (id: string) => (id === needle ? 0 : id.endsWith(`-${needle}`) || id.startsWith(needle) ? 1 : 2);
  return IDS.filter((id) => id.includes(needle))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, limit);
}
