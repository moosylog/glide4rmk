// GLIDE4RMK Guard's label: the same mark wherever Guard speaks (asks, stops,
// fixes), so people learn to recognise it (ADR 0011).

import { ShieldIcon } from "../shared/icons";
import { useTerms } from "../shared/terms";

export function GuardLabel() {
  const term = useTerms();
  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-caption font-semibold uppercase tracking-widest text-accent">
      <ShieldIcon size={12} />
      {term("check.title")}
    </span>
  );
}
