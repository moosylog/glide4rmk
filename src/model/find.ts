// Finding by what was typed, as Pick Key's search does and the `find` query
// (workbench/queries-layout.ts) does: a name holds every word typed, case
// aside; a layer is found by its name or "layer N". Pure.

/** The words typed, lower case; none for an empty search. */
const wordsOf = (typed: string): string[] => typed.trim().toLowerCase().split(/\s+/).filter(Boolean);

/** Whether `text` holds every word of what was typed; an empty search finds nothing. */
export function hasEveryWord(text: string, typed: string): boolean {
  const words = wordsOf(typed);
  const lower = text.toLowerCase();
  return words.length > 0 && words.every((word) => lower.includes(word));
}

/** The layers whose name, or "layer N", holds what was typed as it was typed. */
export function layersFound<L extends { index: number; name: string }>(layers: readonly L[], typed: string): L[] {
  const q = typed.trim().toLowerCase();
  return q ? layers.filter((layer) => `${layer.name} layer ${layer.index}`.toLowerCase().includes(q)) : [];
}
