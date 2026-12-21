import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import "../test/wasm";
import { mockProvider } from "./mock/board";
import { glove80Board } from "./mock/glove80";
import { runContract, SESSION_CONTRACT } from "./contract";
import { recordContract } from "./record-session";
import { replaySession } from "./replay-session";
import { readTranscript, writeTranscript, type Transcript } from "./transcript";

// The kept transcripts: what a board answered to a contract run. A keyboard's own
// is added by hand (`rynkRecord()`, docs/specs/session.md); this one is the
// simulated Glove80's, so a simulation that starts to answer differently fails here.
// Refresh it on purpose: `UPDATE_TRANSCRIPTS=1 npm run t -- src/session/transcript.test.ts`.
const KEPT: Array<{ file: string; board: typeof glove80Board }> = [{ file: "src/session/transcripts/glove80-simulated.json", board: glove80Board }];

async function recordSimulated(board: typeof glove80Board): Promise<Transcript> {
  const session = await mockProvider(board).connect();
  try {
    const { transcript } = await recordContract(session, { writes: true, source: "simulation" });
    return transcript;
  } finally {
    await session.close();
  }
}

describe.each(KEPT)("the transcript $file", ({ file, board }) => {
  it("is what the simulated board answers now", async () => {
    const fresh = writeTranscript(await recordSimulated(board));
    if (process.env.UPDATE_TRANSCRIPTS) writeFileSync(file, fresh);
    expect(fresh === readFileSync(file, "utf8"), "the simulated board answers differently from its transcript").toBe(true);
  });

  it("replays: the contract is kept whole on it, and every request is answered", async () => {
    const transcript = readTranscript(readFileSync(file, "utf8"));
    const replay = replaySession(transcript);
    const results = await runContract(replay.session, { writes: transcript.writes });
    expect(results.filter((one) => one.outcome === "broken")).toEqual([]);
    expect(results.filter((one) => one.outcome === "kept").length).toBeGreaterThan(SESSION_CONTRACT.length / 2);
    expect(replay.remaining()).toBe(0);
  });
});

describe("a replay", () => {
  const kept = () => readTranscript(readFileSync(KEPT[0]!.file, "utf8"));

  it("finds an answer that breaks a promise", async () => {
    const transcript = kept();
    const shape = transcript.calls.find((one) => one.call === "keymap.readAll");
    (shape!.result as unknown[]).pop();
    const results = await runContract(replaySession(transcript).session, { writes: true });
    expect(results.find((one) => one.id === "keymap-shape")).toMatchObject({ outcome: "broken" });
  });

  it("says what was asked and what the transcript has when the requests differ", async () => {
    const { session } = replaySession(kept());
    await expect(session.keymap.readAll()).rejects.toThrow(/request 0: keymap\.readAll.*transcript has device\.capabilities/);
  });

  it("fails an unsupported answer as unsupported, as the session layer does", async () => {
    const transcript: Transcript = { ...kept(), calls: [{ call: "pointing.get", args: [], error: { name: "UnsupportedError", message: "this firmware does not support pointing", code: "unsupported" } }] };
    const { session } = replaySession(transcript);
    const { isUnsupportedError } = await import("./unsupported");
    const error = await session.pointing.get().catch((one: unknown) => one);
    expect(isUnsupportedError(error)).toBe(true);
  });

  it("round-trips through its text", () => {
    const transcript = kept();
    expect(readTranscript(writeTranscript(transcript))).toEqual(transcript);
  });
});
