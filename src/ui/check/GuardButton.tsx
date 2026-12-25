// GLIDE4RMK Guard in the top bar: opens the Guard window, and says at a glance
// how the layout is, in three levels (guardLevel): all fine, warnings, or
// something broken. An outline, never filled: only Review & send is.

import { cx } from "../shared/cx";
import { ShieldAlertIcon, ShieldIcon } from "../shared/icons";
import { useTerms } from "../shared/terms";
import { openCheckLayout, useCheckLayoutOpen } from "./store";
import { useGuardLevel, type GuardLevel } from "./useGuardLevel";

const LOOK: Record<GuardLevel, { border: string; tone: string }> = {
  fine: { border: "border-line-strong hover:border-mute", tone: "text-ok" },
  warning: { border: "border-warn", tone: "text-warn" },
  broken: { border: "border-danger", tone: "text-danger" },
};

export function GuardButton() {
  const open = useCheckLayoutOpen();
  const term = useTerms();
  const { level, count, text } = useGuardLevel();
  const { border, tone } = LOOK[level];
  const Shield = level === "fine" ? ShieldIcon : ShieldAlertIcon;
  const title = text ? `${term("check.title")}: ${text}` : term("check.title");
  return (
    <button
      type="button"
      data-testid="check-layout-open"
      data-level={level}
      onClick={openCheckLayout}
      aria-pressed={open}
      aria-label={title}
      title={title}
      className={cx(
        "flex shrink-0 cursor-pointer items-center gap-x-1.5 rounded-xl border px-2.5 py-1.5 text-body font-semibold text-ink transition-all",
        open && level === "fine" ? "border-accent" : border,
        open ? "bg-raised" : "hover:bg-hover",
      )}
    >
      <Shield size={15} className={cx("shrink-0", tone)} />
      {term("check.buttonLabel")}
      {text && (
        <span data-testid="check-layout-count" className={cx("tnum whitespace-nowrap", tone)}>
          {/* The number alone where the bar is tight (TopBar.tsx, NAME_WIDTH). */}
          <span className="min-[90rem]:hidden">{count}</span>
          <span className="max-[90rem]:hidden">{text}</span>
        </span>
      )}
    </button>
  );
}
