// The Guard window's findings as they are shown: the notes the person asked not
// to be warned about left out, for this layout in this browser, until what a
// note is about changes. One answer for the window, the top bar, the phone menu
// and a key's details.

import { useMemo, useSyncExternalStore } from "react";
import {
  checkLayout,
  findingSignature,
  layoutCheckInputOf,
  type LayoutCheckReport,
  type LayoutFinding,
} from "../../workbench/layout-check";
import type { SavedCheck } from "../../config/saved-check";
import { createSetting, SETTING_KEYS } from "../shared/settings";
import { useWorkbench } from "../shared/state";

/** The newest are kept; a note this old has long changed. */
const KEPT = 500;

function parse(raw: string | null): readonly string[] {
  try {
    const list: unknown = JSON.parse(raw ?? "[]");
    return Array.isArray(list) ? list.filter((entry): entry is string => typeof entry === "string") : [];
  } catch {
    return [];
  }
}

const dismissed = createSetting<readonly string[]>(SETTING_KEYS.guardDismissed, parse, (list) => JSON.stringify(list));

export interface GuardReport extends LayoutCheckReport {
  /** How many notes are hidden. */
  hidden: number;
  dismiss(finding: LayoutFinding): void;
  /** Shows this layout's hidden notes again. */
  restore(): void;
}

export function useGuardReport(savedCheck: SavedCheck | null = null, savedFormat?: string): GuardReport {
  const { bundle, state } = useWorkbench();
  const { want, notes } = state;
  const list = useSyncExternalStore(dismissed.subscribe, dismissed.get, dismissed.get);
  const serial = bundle.info?.serial_number || "unknown";
  return useMemo(() => {
    const input = layoutCheckInputOf({ want, notes }, bundle, { savedCheck, savedFormat });
    const all = checkLayout(input).findings;
    const keyOf = (finding: LayoutFinding) => `${serial}|${findingSignature(finding, input)}`;
    const told = new Set(list);
    // An error is never hidden.
    const findings = all.filter((finding) => finding.severity === "error" || !told.has(keyOf(finding)));
    const counts = { total: findings.length, error: 0, warning: 0, info: 0 };
    for (const finding of findings) counts[finding.severity] += 1;
    return {
      findings,
      counts,
      hidden: all.length - findings.length,
      dismiss: (finding) => dismissed.set([...dismissed.get().filter((entry) => entry !== keyOf(finding)), keyOf(finding)].slice(-KEPT)),
      restore: () => dismissed.set(dismissed.get().filter((entry) => !entry.startsWith(`${serial}|`))),
    };
  }, [want, notes, bundle, savedCheck, savedFormat, list, serial]);
}
