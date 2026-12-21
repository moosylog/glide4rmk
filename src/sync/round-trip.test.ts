import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import "../test/wasm";
import { mockProvider } from "../session/mock/board";
import { glove80Board } from "../session/mock/glove80";
import { recordRun } from "../session/record-session";
import { replaySession } from "../session/replay-session";
import { readTranscript, writeTranscript, type Transcript } from "../session/transcript";
import type { ImageFeatures } from "./index";
import { runRoundTrip } from "./round-trip";

// The kept round trips: what a board answered to read, plan, write and read back.
// This one is the simulated Glove80's, so a change to the write path (other rows
// written, other reads) or to the simulation fails here. Refresh it on purpose:
// `UPDATE_TRANSCRIPTS=1 npm run t -- src/sync/round-trip.test.ts`.
const FILE = "src/session/transcripts/glove80-simulated-round-trip.json";
const FEATURES: ImageFeatures = { scenesSupported: true, conditionalScenesSupported: true, pointingSupported: false, lightingOutputSupported: false, layerMetadata: true };

async function recordSimulated(): Promise<Transcript> {
  const session = await mockProvider(glove80Board).connect();
  try {
    return (await recordRun(session, (recorded) => runRoundTrip(recorded, FEATURES), { writes: true, source: "simulation" })).transcript;
  } finally {
    await session.close();
  }
}

const kept = () => readTranscript(readFileSync(FILE, "utf8"));

describe("the round trip on a transcript", () => {
  it("is what the simulated board answers now", async () => {
    const fresh = writeTranscript(await recordSimulated());
    if (process.env.UPDATE_TRANSCRIPTS) writeFileSync(FILE, fresh);
    expect(fresh === readFileSync(FILE, "utf8"), "the simulated board answers differently from its round-trip transcript").toBe(true);
  });

  it("replays: the key is written, read back and put back, and every request is answered", async () => {
    const replay = replaySession(kept());
    const result = await runRoundTrip(replay.session, FEATURES);
    expect(result.stored).toBeGreaterThan(0);
    expect(result.restored).toBeGreaterThan(0);
    expect(replay.remaining()).toBe(0);
  });

  it("fails when the keyboard reads back something else", async () => {
    const transcript = kept();
    const reads = transcript.calls.filter((one) => one.call === "keymap.readAll");
    reads[1]!.result = reads[0]!.result;
    await expect(runRoundTrip(replaySession(transcript).session, FEATURES)).rejects.toThrow(/holds something else/);
  });

  it("fails when the write path asks for something else", async () => {
    const transcript = kept();
    const row = transcript.calls.find((one) => one.call === "keymap.setRows")!;
    row.args = [...row.args.slice(0, 1), 99, ...row.args.slice(2)];
    await expect(runRoundTrip(replaySession(transcript).session, FEATURES)).rejects.toThrow(/request \d+: keymap\.setRows/);
  });
});
