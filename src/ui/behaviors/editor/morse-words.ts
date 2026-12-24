// A tap pattern's taps and holds in words, as GLIDE names a tap-dance's taps:
// "Single tap", "Hold", "Double tap, then hold"; an unusual mix is spelled out.

import { patternElements } from "../../../model/morse";
import type { useTerms } from "../../shared/terms";

export function patternWords(term: ReturnType<typeof useTerms>, pattern: number): string {
  const elements = patternElements(pattern);
  const holds = elements.filter((element) => element === "hold").length;
  const taps = elements.length - holds;
  const tapWords = (count: number) => (count === 1 ? term("morse.tap1") : count === 2 ? term("morse.tap2") : count === 3 ? term("morse.tap3") : term("morse.taps", { count }));
  if (holds === 0) return tapWords(taps);
  if (taps === 0) return holds === 1 ? term("word.hold") : term("morse.holds", { count: holds });
  if (holds === 1 && elements.at(-1) === "hold") return term("morse.thenHold", { taps: taps === 1 ? term("word.tap") : tapWords(taps) });
  return elements.map((element, i) => (i === 0 ? term(`word.${element}`) : term(`word.${element}`).toLowerCase())).join(", ");
}
