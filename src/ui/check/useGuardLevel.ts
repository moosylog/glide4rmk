// How the layout is, in one of three levels: what the top bar, a phone's ⋮ menu
// and Review & send say of Guard's report. Cleanup tips are in the Guard window
// only: nothing is wrong, so they raise no level and no number.

import type { LayoutCheckReport } from "../../workbench/layout-check";
import { useTerms, type TermId } from "../shared/terms";
import { useGuardReport } from "./useGuardReport";

export type GuardLevel = "fine" | "warning" | "broken";

/** The worst level found, and how many findings are of it. */
export function guardLevel({ error, warning }: LayoutCheckReport["counts"]): { level: GuardLevel; count: number } {
  if (error > 0) return { level: "broken", count: error };
  if (warning > 0) return { level: "warning", count: warning };
  return { level: "fine", count: 0 };
}

const WORDS: Record<Exclude<GuardLevel, "fine">, { one: TermId; many: TermId }> = {
  broken: { one: "check.problemOne", many: "check.problemMany" },
  warning: { one: "check.warningOne", many: "check.warningMany" },
};

/** The level now, with its words ("1 problem", "2 warnings"); no words when all is fine. */
export function useGuardLevel(): { level: GuardLevel; count: number; text: string | null } {
  const term = useTerms();
  const { level, count } = guardLevel(useGuardReport().counts);
  return { level, count, text: level === "fine" ? null : term(WORDS[level][count === 1 ? "one" : "many"], { count }) };
}
