// The Guard window sorts findings by what to do first (severity), then by
// mechanism (category) inside each urgency.

import { CHECK_CATEGORIES, type CheckCategory, type CheckSeverity, type LayoutFinding } from "../../workbench/layout-check";
import type { TermId } from "../shared/terms";

const URGENCIES: readonly { severity: CheckSeverity; heading: TermId; lead: TermId }[] = [
  { severity: "error", heading: "check.urgency.error", lead: "check.urgency.errorLead" },
  { severity: "warning", heading: "check.urgency.warning", lead: "check.urgency.warningLead" },
  { severity: "info", heading: "check.urgency.info", lead: "check.urgency.infoLead" },
];

export interface UrgencyGroup {
  severity: CheckSeverity;
  heading: TermId;
  lead: TermId;
  count: number;
  categories: Array<{ category: CheckCategory; items: LayoutFinding[] }>;
}

/** Findings by urgency, then by category; urgencies without findings are left out. */
export function groupByUrgency(findings: readonly LayoutFinding[]): UrgencyGroup[] {
  const out: UrgencyGroup[] = [];
  for (const urgency of URGENCIES) {
    const ofSeverity = findings.filter((finding) => finding.severity === urgency.severity);
    if (ofSeverity.length === 0) continue;
    const categories = CHECK_CATEGORIES.map((category) => ({
      category,
      items: ofSeverity.filter((finding) => finding.category === category),
    })).filter((group) => group.items.length > 0);
    out.push({ ...urgency, count: ofSeverity.length, categories });
  }
  return out;
}
