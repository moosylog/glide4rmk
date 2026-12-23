// The report of a failed import or export (TransferReport.tsx shows it).

import type { TransferReport } from "./TransferReport";

/** Build the report for a thrown error, keeping the message whole. */
export function errorReport(headline: string, error: unknown): TransferReport {
  const message = error instanceof Error ? error.message : String(error);
  // The headline stays scannable; the message keeps its own structure below it,
  // because that is where the layer and key names live.
  return { outcome: "error", headline, detail: message };
}
