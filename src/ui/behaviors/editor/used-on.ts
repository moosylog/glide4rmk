// How many keys use the entry an editor has open, in both voices: the
// tap pattern and timing profile editors say it as the fork editor does, so
// deleting or changing one is not blind.

import type { useTerms } from "../../shared/terms";

export function usedOnKeys(term: ReturnType<typeof useTerms>, count: number): string {
  return term(count === 0 ? "usage.onKeysNone" : count === 1 ? "usage.onKeysOne" : "usage.onKeysMany", { count });
}
