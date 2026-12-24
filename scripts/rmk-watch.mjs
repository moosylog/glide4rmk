// Whether RMK's Rynk changed since our pin: the weekly watch
// (.github/workflows/rmk-watch.yml). RMK keeps its protocol as snapshots, one
// line a frame or a shape with its bytes (rmk-types/src/protocol/rynk/snapshots).
//
//   the fork      its branch in flake.lock, against the pinned revision
//   standard RMK  its main branch, against the standard RMK our pin contains
//                 (their merge base): the two differ by design, so it is
//                 compared with itself, not with the fork
//
// A change is kept in one issue: updated while it is open, never a second. One
// closed without moving the pin stays closed until RMK changes again.
//
//   node scripts/rmk-watch.mjs            prints the report, or that nothing changed
//   node scripts/rmk-watch.mjs --issue    and opens or updates the issue (needs `gh`)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SNAPSHOTS = "rmk-types/src/protocol/rynk/snapshots";
const STANDARD = { url: "https://github.com/rmk-rs/rmk", branch: "main" };
export const TITLE = "RMK's protocol changed since our pin";
const LABEL = "rmk-watch";
/** How many lines a part of the report lists; the rest is counted. */
const LISTED = 60;

/* ---- the comparison: pure -------------------------------------------------- */

/** Snapshot files (name to text) as entries: a frame file's belong to the
 *  command their label starts with, a value file's to the shape. */
export function entriesOf(files) {
  const entries = { commands: new Map(), shapes: new Map() };
  for (const [file, text] of Object.entries(files)) {
    const kind = file.endsWith("_values.snap") ? "shapes" : "commands";
    for (const line of text.split("\n")) {
      if (line.trim() === "" || line.startsWith("#")) continue;
      // The label ends at the column gap, at least two spaces; its bytes follow.
      const gap = /^(.*?\S)\s{2,}((?:[0-9a-f]{2} )*[0-9a-f]{2})?\s*$/.exec(line);
      const [, label, bytes = ""] = gap ?? [];
      if (label === undefined) throw new Error(`${file}: cannot read the line "${line}"`);
      const name = kind === "commands" ? label.split(" ")[0] : label.split(/::|[{(<\s]/)[0];
      const of = entries[kind];
      if (!of.has(name)) of.set(name, new Map());
      of.get(name).set(label, bytes);
    }
  }
  if (entries.commands.size === 0 || entries.shapes.size === 0) throw new Error(`no snapshots found under ${SNAPSHOTS}: RMK moved or renamed them`);
  return entries;
}

/** What differs between two sets of names: added, removed, and changed with each line's bytes before and after. */
function differ(before, after) {
  const names = [...new Set([...before.keys(), ...after.keys()])].sort();
  const found = { added: [], removed: [], changed: [] };
  for (const name of names) {
    const [was, is] = [before.get(name), after.get(name)];
    if (!was) found.added.push(name);
    else if (!is) found.removed.push(name);
    else {
      const lines = [...new Set([...was.keys(), ...is.keys()])].sort().filter((label) => was.get(label) !== is.get(label));
      if (lines.length > 0) found.changed.push({ name, lines: lines.map((label) => ({ label, was: was.get(label), is: is.get(label) })) });
    }
  }
  return found;
}

/** The commands and shapes that changed between two snapshot folders; null when none did. */
export function compare(before, after) {
  const [was, is] = [entriesOf(before), entriesOf(after)];
  const change = { commands: differ(was.commands, is.commands), shapes: differ(was.shapes, is.shapes) };
  const count = Object.values(change).reduce((sum, { added, removed, changed }) => sum + added.length + removed.length + changed.length, 0);
  return count === 0 ? null : change;
}

/** RMK's own text goes in code, so nothing in it is a mention, a link or markup. */
const code = (text) => `\`${text.replaceAll("`", "'")}\``;
const short = (rev) => rev.slice(0, 8);

function partLines(title, { added, removed, changed }) {
  const lines = [];
  if (added.length > 0) lines.push(`- **${title} added:** ${added.map(code).join(", ")}`);
  if (removed.length > 0) lines.push(`- **${title} removed:** ${removed.map(code).join(", ")}`);
  if (changed.length === 0) return lines;
  lines.push(`- **${title} changed:** ${changed.map(({ name }) => code(name)).join(", ")}`);
  const details = changed.flatMap(({ lines: each }) =>
    each.flatMap(({ label, was, is }) => [...(was === undefined ? [] : [`- ${label}  ${was}`]), ...(is === undefined ? [] : [`+ ${label}  ${is}`])]),
  );
  const more = details.length > LISTED ? [`(${details.length - LISTED} more lines)`] : [];
  lines.push("", "```diff", ...details.slice(0, LISTED).map((line) => line.replaceAll("```", "'''")), ...more, "```", "");
  return lines;
}

/** The issue's text for what changed on each side; null when nothing did.
 *  `sides`: `{ name, url, from, to, change }`. */
export function reportOf(sides) {
  const changed = sides.filter(({ change }) => change);
  if (changed.length === 0) return null;
  const parts = changed.flatMap(({ name, url, from, to, change }) => [
    `## ${name}`,
    "",
    `[${short(from)} to ${short(to)}](${url}/compare/${from}...${to})`,
    "",
    ...partLines("Commands", change.commands),
    ...partLines("Shapes", change.shapes),
    "",
  ]);
  // What changed, whatever revision it is seen at: the same change is the same issue.
  const mark = createHash("sha256").update(JSON.stringify(changed.map(({ name, change }) => [name, change]))).digest("hex").slice(0, 16);
  const body = [
    "RMK's snapshots of the Rynk protocol differ from those at our pin (`flake.lock`). Nothing here is broken: the pin decides what the app speaks. This is what the next pin brings, and what a keyboard with newer firmware may answer.",
    "",
    ...parts,
    "A type the app uses is translated in the session's protocol files (ADR 0129). What standard RMK knows is listed in `src/session/mock/standard-rmk.ts` and `src/model/standard-rmk.ts`.",
    "",
    "_Kept up to date every week by `scripts/rmk-watch.mjs` while it is open._",
    `<!-- rmk-watch ${mark} -->`,
  ].join("\n");
  return { body, mark };
}

/** What to do with the report, given the watch's issues (`{ number, state, body }`, newest first). */
export function planIssue(report, issues) {
  if (!report) return { action: "none", why: "nothing changed" };
  const open = issues.find(({ state }) => state === "open");
  if (open) return open.body === report.body ? { action: "none", why: `issue #${open.number} says it already` } : { action: "update", number: open.number };
  const known = issues.find(({ body }) => body?.includes(`<!-- rmk-watch ${report.mark} -->`));
  return known ? { action: "none", why: `issue #${known.number} reported this change and was closed` } : { action: "open" };
}

/* ---- reading RMK, and the issue -------------------------------------------- */

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", maxBuffer: 1 << 26, stdio: ["ignore", "pipe", "inherit"] }).trim();

function snapshotsAt(repo, rev) {
  const files = git(repo, "ls-tree", "--name-only", rev, `${SNAPSHOTS}/`).split("\n").filter((file) => file.endsWith(".snap"));
  return Object.fromEntries(files.map((file) => [path.posix.basename(file), git(repo, "show", `${rev}:${file}`)]));
}

/** Both sides, read with git from a history without file contents (they are fetched as they are read). */
export function readSides({ pin, fork, standard }) {
  const repo = mkdtempSync(path.join(tmpdir(), "rmk-watch-"));
  try {
    git(repo, "init", "--quiet", "--bare");
    for (const [name, { url, branch }] of Object.entries({ fork, standard })) {
      git(repo, "remote", "add", name, url);
      git(repo, "fetch", "--quiet", "--no-tags", "--filter=blob:none", name, `+refs/heads/${branch}:refs/remotes/${name}/head`);
    }
    // The pin may have left the branch (a rebuilt `assembled`): fetch it by itself.
    git(repo, "fetch", "--quiet", "--no-tags", "--filter=blob:none", "fork", pin);
    const base = git(repo, "merge-base", pin, "standard/head");
    const side = (name, url, from, head) => {
      const to = git(repo, "rev-parse", head);
      return { name, url, from, to, change: compare(snapshotsAt(repo, from), snapshotsAt(repo, to)) };
    };
    return [side("Standard RMK", standard.url, base, "standard/head"), side("The fork", fork.url, pin, "fork/head")];
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
}

/** The fork's repository, branch and pinned revision, from flake.lock. */
export function pinOf(lock) {
  const { locked, original } = JSON.parse(lock).nodes.rmk;
  return { pin: locked.rev, fork: { url: `https://github.com/${locked.owner}/${locked.repo}`, branch: original.ref } };
}

const gh = (args, input) => execFileSync("gh", args, { encoding: "utf8", input, stdio: ["pipe", "pipe", "inherit"] }).trim();

function settleIssue(report) {
  if (!report) return planIssue(report, []).why;
  const repo = process.env.GITHUB_REPOSITORY;
  if (gh(["api", `repos/${repo}`, "--jq", ".has_issues"]) !== "true") {
    throw new Error("RMK's protocol changed, and this repository has Issues turned off, so the change cannot be reported there. Turn them on in Settings, General, Features; the report is in this run's summary.");
  }
  gh(["label", "create", LABEL, "--repo", repo, "--force", "--color", "8250df", "--description", "RMK's protocol against our pin (scripts/rmk-watch.mjs)"]);
  const issues = JSON.parse(gh(["issue", "list", "--repo", repo, "--label", LABEL, "--state", "all", "--json", "number,state,body"])).map((issue) => ({ ...issue, state: issue.state.toLowerCase() }));
  const plan = planIssue(report, issues);
  if (plan.action === "open") return `opened ${gh(["issue", "create", "--repo", repo, "--title", TITLE, "--label", LABEL, "--body-file", "-"], report.body)}`;
  if (plan.action === "update") return `updated ${gh(["issue", "edit", String(plan.number), "--repo", repo, "--body-file", "-"], report.body)}`;
  return plan.why;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const sides = readSides({ ...pinOf(readFileSync(path.join(ROOT, "flake.lock"), "utf8")), standard: STANDARD });
  const report = reportOf(sides);
  const seen = sides.map(({ name, from, to, change }) => `- ${name}: ${short(from)} to ${short(to)}, ${change ? "changed" : "no change to the protocol"}`).join("\n");
  const say = (text) => {
    console.log(text);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n\n`);
  };
  say(seen);
  if (report) say(report.body);
  if (process.argv.includes("--issue")) say(`Issue: ${settleIssue(report)}`);
}
