// The weekly RMK watch (scripts/rmk-watch.mjs, .github/workflows/rmk-watch.yml):
// what it calls a change, what it says, and that one change is one issue. The
// two sides are read from throwaway git repositories, as it reads RMK's.

import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterAll, describe, expect, it, vi } from "vitest";

interface Difference {
  added: string[];
  removed: string[];
  changed: Array<{ name: string; lines: Array<{ label: string; was?: string; is?: string }> }>;
}
type Change = { commands: Difference; shapes: Difference };
type Files = Record<string, string>;
interface Side { name: string; url: string; from: string; to: string; change: Change | null }
interface Report { body: string; mark: string }
interface Watch {
  compare(before: Files, after: Files): Change | null;
  reportOf(sides: Side[]): Report | null;
  planIssue(report: Report | null, issues: Array<{ number: number; state: string; body: string }>): { action: string; number?: number; why?: string };
  pinOf(lock: string): { pin: string; fork: { url: string; branch: string } };
  readSides(from: { pin: string; fork: { url: string; branch: string }; standard: { url: string; branch: string } }): Side[];
}

const SCRIPT = fileURLToPath(new URL("../../scripts/rmk-watch.mjs", import.meta.url));
const { compare, reportOf, planIssue, pinOf, readSides } = (await import(/* @vite-ignore */ pathToFileURL(SCRIPT).href)) as Watch;

const frames = (...lines: string[]): Files => ({ "wire_frames.snap": ["# Wire-format FRAME snapshot", "", "GetVersion request ()   02 01 02 01 00", ...lines].join("\n") });
const values = (...lines: string[]): Files => ({ "wire_values.snap": ["# Wire-format TYPE snapshot", "", "Action::No   00", ...lines].join("\n") });
const COMBO = "Combo{[Single(A)],Morse(1),L2}   01 02 01 00 04 05 01 01 02";
const BEFORE = { ...frames("GetCombo request 3   05 01 03 01 03 00", "GetWpm request ()   04 05 08 01 00"), ...values(COMBO) };

describe("comparing RMK's snapshots", () => {
  it("finds nothing in the same lines, whatever their order, spacing or comments", () => {
    const after = { "wire_frames.snap": BEFORE["wire_frames.snap"].split("\n").reverse().join("\n").replaceAll("   ", "        "), "wire_values.snap": `${BEFORE["wire_values.snap"]}\n# another note` };
    expect(compare(BEFORE, after)).toBeNull();
    expect(reportOf([{ name: "The fork", url: "u", from: "a", to: "b", change: null }])).toBeNull();
  });

  it("names the commands and shapes that are new, gone or changed, with their bytes", () => {
    const after = {
      ...frames("GetCombo request 3   05 01 03 01 04 00"),
      ...values("Combo{[Single(A)],Morse(1),L2}   01 02 01 00 04 05 01 04", "KeyAction::Sticky(No,0)   06 00 00"),
      "lighting_wire_frames.snap": "GetLightingState request   04 02 09 01 00",
    };
    const change = compare(BEFORE, after)!;
    expect(change.commands).toEqual({
      added: ["GetLightingState"],
      removed: ["GetWpm"],
      changed: [{ name: "GetCombo", lines: [{ label: "GetCombo request 3", was: "05 01 03 01 03 00", is: "05 01 03 01 04 00" }] }],
    });
    expect(change.shapes.added).toEqual(["KeyAction"]);
    expect(change.shapes.changed.map(({ name }) => name)).toEqual(["Combo"]);
    const { body } = reportOf([{ name: "Standard RMK", url: "https://github.com/rmk-rs/rmk", from: "1".repeat(40), to: "2".repeat(40), change }])!;
    expect(body).toContain("**Commands added:** `GetLightingState`");
    expect(body).toContain("**Commands removed:** `GetWpm`");
    expect(body).toContain("- Combo{[Single(A)],Morse(1),L2}  01 02 01 00 04 05 01 01 02\n+ Combo{[Single(A)],Morse(1),L2}  01 02 01 00 04 05 01 04");
  });

  it("fails, and reports nothing, when the snapshots are not where they were or cannot be read", () => {
    expect(() => compare(BEFORE, {})).toThrow(/moved or renamed/);
    expect(() => compare(BEFORE, { ...BEFORE, "wire_values.snap": "Action::No = zero" })).toThrow(/cannot read the line/);
  });
});

describe("the watch's one issue", () => {
  const report = (after: Files) => reportOf([{ name: "The fork", url: "u", from: "a".repeat(40), to: "b".repeat(40), change: compare(BEFORE, after) }])!;
  const first = report({ ...BEFORE, ...values(COMBO, "New   01") });
  const later = report({ ...BEFORE, ...values(COMBO, "New   01", "Newer   02") });
  const issue = (number: number, state: string, { body }: Report) => ({ number, state, body });

  it("is opened by a change, and by nothing else", () => {
    expect(planIssue(first, [])).toEqual({ action: "open" });
    expect(planIssue(null, [])).toMatchObject({ action: "none" });
    expect(planIssue(null, [issue(7, "open", first)])).toMatchObject({ action: "none" });
  });

  it("is updated while it is open, never joined by a second", () => {
    expect(planIssue(later, [issue(7, "open", first)])).toEqual({ action: "update", number: 7 });
    expect(planIssue(first, [issue(7, "open", first)])).toMatchObject({ action: "none" });
  });

  it("stays closed for the change it reported, and a new change opens another", () => {
    expect(planIssue(first, [issue(7, "closed", first)])).toMatchObject({ action: "none" });
    expect(planIssue(later, [issue(7, "closed", first)])).toEqual({ action: "open" });
  });
});

describe("reading both sides", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "rmk-watch-test-"));
  afterAll(() => {
    vi.unstubAllEnvs();
    rmSync(dir, { recursive: true, force: true });
  });
  const git = (...args: string[]) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8" }).trim();
  const commit = (files: Files) => {
    const folder = path.join(dir, "rmk-types/src/protocol/rynk/snapshots");
    mkdirSync(folder, { recursive: true });
    for (const [name, text] of Object.entries(files)) writeFileSync(path.join(folder, name), `${text}\n`);
    git("add", "-A");
    git("commit", "--quiet", "--allow-empty", "-m", "snapshots");
    return git("rev-parse", "HEAD");
  };

  it("takes the pin from the lock, and compares standard RMK with what the pin holds of it", () => {
    // Git reads file contents as they are needed, which it does from a folder only when told it may.
    vi.stubEnv("GIT_ALLOW_PROTOCOL", "file");
    git("init", "--quiet", "-b", "main");
    git("config", "uploadpack.allowFilter", "true");
    git("config", "uploadpack.allowAnySHA1InWant", "true");
    const base = commit(BEFORE);
    git("checkout", "--quiet", "-b", "assembled");
    const pin = commit({ ...BEFORE, ...values(COMBO, "OnlyInTheFork   09") });
    const url = pathToFileURL(dir).href;
    const sides = () => readSides({ pin, fork: { url, branch: "assembled" }, standard: { url, branch: "main" } });

    // The fork differs from standard RMK by design: that is no change.
    expect(sides().map(({ from, change }) => ({ from, change }))).toEqual([{ from: base, change: null }, { from: pin, change: null }]);

    git("checkout", "--quiet", "main");
    const head = commit({ ...BEFORE, ...frames("GetCombo request 3   05 01 03 01 03 00", "GetWpm request ()   04 05 08 01 00", "Sleep request ()   01") });
    const [standard, fork] = sides();
    expect(standard).toMatchObject({ from: base, to: head, change: { commands: { added: ["Sleep"] } } });
    expect(fork.change).toBeNull();
  });

  it("reads this repository's own lock", () => {
    const { pin, fork } = pinOf(readFileSync(fileURLToPath(new URL("../../flake.lock", import.meta.url)), "utf8"));
    expect(pin).toMatch(/^[0-9a-f]{40}$/);
    expect(fork).toEqual({ url: "https://github.com/colonelpanic8/rmk", branch: "assembled" });
  });
});
