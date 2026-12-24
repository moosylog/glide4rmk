// How much of the keyboard's shared macro space the macros take with this one
// as it is now: a bar that turns red past the limit.

import { SectionLabel } from "../../shared/kit";
import { NEARLY } from "../../../model/lighting/scene-budget";
import { cx } from "../../shared/cx";
import { UsageBar } from "../../shared/UsageBar";
import { useTerms } from "../../shared/terms";

export function MacroSpace({ used, bytes, compact = false }: { used: number; bytes: number; compact?: boolean }) {
  const term = useTerms();
  const over = used > bytes;
  const count = (
    <span className={cx("tnum", compact ? "text-small" : "text-body", over ? "text-danger" : used >= bytes * NEARLY ? "text-warn" : "text-mute")}>
      {used} / {bytes} bytes
    </span>
  );
  return (
    <div data-testid="macro-space" className={cx("flex flex-col", compact ? "gap-1 px-1 pt-1" : "gap-2")}>
      <div className="flex items-baseline justify-between">
        {compact ? <span className="text-small text-faint">{term("device.macroSpace")}</span> : <SectionLabel>{term("device.macroSpace")}</SectionLabel>}
        {count}
      </div>
      <UsageBar used={used} capacity={bytes} thin={compact} tone={used >= bytes * NEARLY ? "warn" : "accent"} />
    </div>
  );
}
