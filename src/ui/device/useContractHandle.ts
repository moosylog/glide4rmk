// The session contract by hand (src/session/contract.ts): with
// `localStorage.setItem("rynk:contract", "1")`, a connected workbench puts
// `rynkContract()` on the page, so a real keyboard can be checked against the
// promises the simulated boards keep, and `rynkRecord()`, which runs the same
// checks and returns what the keyboard answered as a transcript (ADR 0091) to
// keep in `src/session/transcripts/`. Off unless set; nothing on the page shows it.

import { useEffect } from "react";
import { contractEnabled } from "../../session/contract-flag";
import type { runContract } from "../../session/contract";
import type { recordContract } from "../../session/record-session";
import type { RynkSession } from "../../session/types";

type ContractOptions = { writes?: boolean };
type ContractHandle = (options?: ContractOptions) => ReturnType<typeof runContract>;
type RecordHandle = (options?: ContractOptions) => Promise<string>;

export function useContractHandle(session: RynkSession): void {
  useEffect(() => {
    if (!contractEnabled()) return;
    const page = globalThis as typeof globalThis & { rynkContract?: ContractHandle; rynkRecord?: RecordHandle };
    page.rynkContract = async (options) => {
      const { runContract: run } = await import("../../session/contract");
      const results = await run(session, options);
      console.table(results);
      return results;
    };
    page.rynkRecord = async (options) => {
      const { recordContract: record } = await import("../../session/record-session");
      const { writeTranscript } = await import("../../session/transcript");
      const run: Awaited<ReturnType<typeof recordContract>> = await record(session, { ...options, source: "keyboard" });
      console.table(run.results);
      return writeTranscript(run.transcript);
    };
    return () => {
      delete page.rynkContract;
      delete page.rynkRecord;
    };
  }, [session]);
}
