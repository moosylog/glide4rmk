// How full something is: a bar that turns red past the limit.

import { cx } from "./cx";

export function UsageBar({ used, capacity, thin = false, tone = "accent" }: { used: number; capacity: number; thin?: boolean; tone?: "accent" | "warn" }) {
  const over = used > capacity;
  return (
    <div className={cx("overflow-hidden rounded-full bg-well", thin ? "h-1" : "h-1.5")}>
      <div
        className={cx("h-full rounded-full", over ? "bg-danger" : tone === "warn" ? "bg-warn" : "bg-accent-deep")}
        style={{ width: `${Math.min(100, (used / Math.max(1, capacity)) * 100)}%` }}
      />
    </div>
  );
}
