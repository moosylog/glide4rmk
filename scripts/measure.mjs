// One command for the Measurements table of docs/architecture-evaluation.md (todo 104):
//   npm run measure                    every row (the whole suite and tsc run: about 5 minutes on 2 cores)
//   npm run measure -- --quick         only the rows that take seconds (no tests, tsc, t:related)
//   npm run measure -- --related src/model/key-slots.ts,src/workbench/reducer.ts
//                                      the files for the t:related row (these two by default)
// Each row prints as a line of the table. Commands run with execFile-style argument lists,
// never through a shell string, so nothing here can redirect to a file by accident.

import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const args = process.argv.slice(2);
const quick = args.includes("--quick");
const relatedAt = args.indexOf("--related");
const relatedFiles = relatedAt >= 0 ? args[relatedAt + 1].split(",") : ["src/workbench/reducer.ts", "src/model/key-slots.ts"];
const env = { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0", CI: "" };
const nf = (n) => n.toLocaleString("en-US");

/** Runs a command; returns its output, exit status and wall time in seconds. */
function run(cmd, cmdArgs, cwd = process.cwd()) {
  const start = performance.now();
  const done = spawnSync(cmd, cmdArgs, { encoding: "utf8", env, cwd, maxBuffer: 1 << 28 });
  return { out: `${done.stdout ?? ""}${done.stderr ?? ""}`, status: done.status, seconds: (performance.now() - start) / 1000 };
}
const git = (...a) => run("git", a).out.trim();
const row = (label, value) => console.log(`| ${label} | ${value} |`);

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const file = path.join(dir, name);
    if (statSync(file).isDirectory()) files.push(...walk(file));
    else files.push(file);
  }
  return files;
}
const lineCount = (file) => readFileSync(file, "utf8").split("\n").length - 1;
const isTest = (file) => /\.test\.tsx?$/.test(file);
const isSource = (file) => /\.tsx?$/.test(file) && !isTest(file) && !file.endsWith(".d.ts");
const layerOf = (file) => file.split("/")[1];
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

const sha = git("rev-parse", "HEAD");
console.log(`## Measurements (${new Date().toISOString().slice(0, 10)}, \`master\` at \`${sha}\`; ${spawnSync("nproc", { encoding: "utf8" }).stdout.trim()} cores, Node ${process.versions.node})\n`);
console.log("| | |\n|---|---|");

// Lines and files per layer (the test helpers, the guards and the generated client are not layers).
const all = walk("src").filter((file) => !file.startsWith("src/vendor/"));
const layers = {};
for (const file of all.filter(isSource)) {
  const layer = layerOf(file);
  if (["test", "architecture"].includes(layer) || !file.includes(`src/${layer}/`)) continue;
  layers[layer] = (layers[layer] ?? 0) + lineCount(file);
}
const byLines = Object.entries(layers).sort((a, b) => b[1] - a[1]);
row("Lines (non-test, without `src/test/`, `src/architecture/` and the vendor; `.ts` and `.tsx`)", `${byLines.map(([name, n]) => `\`${name}/\` ${nf(n)}`).join("; ")}; total ${nf(byLines.reduce((sum, [, n]) => sum + n, 0))}`);
const perFolder = {};
for (const file of all) if (file.includes(`src/${layerOf(file)}/`)) perFolder[layerOf(file)] = (perFolder[layerOf(file)] ?? 0) + 1;
const top = Object.entries(perFolder).sort((a, b) => b[1] - a[1]).slice(0, 8);
row("Files under `src/` (without the vendor)", `${nf(all.length)} (${top.map(([name, n]) => `\`${name}/\` ${n}`).join(", ")})`);
const biggest = all.filter(isSource).map((file) => [file, lineCount(file)]).sort((a, b) => b[1] - a[1]).slice(0, 3);
const budget = readFileSync("src/architecture/file-size.test.ts", "utf8").match(/OVER_BUDGET[^=]*=\s*\{([\s\S]*?)\n\};/)?.[1].match(/"[^"]+":/g)?.length ?? 0;
row("Biggest source files", `${biggest.map(([file, n]) => `\`${file.replace("src/", "")}\` ${n}`).join("; ")}; the file-size budget list has ${budget} entries`);

// Boundaries: baselines, model's upward imports, write calls outside session/ and sync/, import cycles.
const baselines = readdirSync("src/architecture").filter((name) => name.endsWith(".baseline.json"))
  .map((name) => `${name.replace(".baseline.json", "")} ${JSON.parse(readFileSync(`src/architecture/${name}`, "utf8")).length}`);
const modelUp = (layer) => all.filter((file) => file.startsWith("src/model/") && !isTest(file)).filter((file) => new RegExp(`from "(\\.\\./)+${layer}[/"]`).test(readFileSync(file, "utf8"))).length;
const WRITE = /\bsession\.((?:[\w$]+\.)*)((?:set|replace|clear|write|delete|remove|add|forget)[\w$]*)\s*\(/g;
const writes = all.filter((file) => isSource(file) && !/^src\/(session|sync|test)\//.test(file))
  .map((file) => [file, [...readFileSync(file, "utf8").matchAll(WRITE)].length]).filter(([, n]) => n > 0);
const tmp = mkdtempSync(path.join(tmpdir(), "measure-"));
// madge 8 reads its options from a `.madgerc` in the folder it runs from, so each run gets its own.
const cycles = (skipTypeImports) => {
  const home = mkdtempSync(path.join(tmp, "madge-"));
  writeFileSync(path.join(home, ".madgerc"), JSON.stringify({ detectiveOptions: { ts: { skipTypeImports } } }));
  const found = run("npx", ["--yes", "madge@8", "--circular", "--extensions", "ts,tsx", "--ts-config", path.resolve("tsconfig.app.json"), path.resolve("src")], home);
  return found.out.match(/Found (\d+) circular/)?.[1] ?? (found.out.includes("No circular") ? "0" : "n/a (madge did not run)");
};
row("Boundaries", `baseline entries: ${baselines.join(", ")}; \`model/\` files importing \`session/\` ${modelUp("session")}, \`sync/\` ${modelUp("sync")}; import cycles ${cycles(false)} with type imports, ${cycles(true)} without; write calls outside \`session/\` and \`sync/\` ${writes.reduce((sum, [, n]) => sum + n, 0)} (${writes.map(([file, n]) => `\`${path.basename(file)}\` ${n}`).join(", ") || "none"})`);
rmSync(tmp, { recursive: true, force: true });

/** The totals of a vitest run, from its own summary lines. */
function suite(label, command) {
  const done = run("npx", command);
  const text = done.out;
  const files = text.match(/Test Files\s+(?:\d+ failed \| )?(\d+) passed[^(]*\((\d+)\)/);
  const tests = text.match(/Tests\s+(?:\d+ failed \| )?(\d+) passed(?: \| (\d+) skipped)?[^(]*\((\d+)\)/);
  const parts = text.match(/Duration\s+[\d.]+m?s \((.*)\)/)?.[1] ?? "no breakdown";
  const bad = done.status === 0 ? "" : " (FAILED: run it directly)";
  return `${label}: ${tests ? nf(Number(tests[3])) : "?"} tests in ${files ? files[2] : "?"} files${tests?.[2] ? ` (${tests[2]} skipped)` : ""}, ${done.seconds.toFixed(0)} s wall (${parts}; summed over files)${bad}`;
}
if (!quick) {
  const click = all.filter((file) => file.endsWith(".click.test.tsx")).length;
  row("Tests", `${suite("whole run", ["vitest", "run"])}; ${click} \`*.click.test.tsx\``);
  row("`t:related`", relatedFiles.map((file) => suite(`\`${file.replace("src/", "")}\``, ["vitest", "related", "--run", file])).join("; "));
  const tsc = run("npx", ["tsc", "-b", "--force"]);
  const lint = run("npx", ["oxlint"]);
  const warnings = lint.out.split("\n").filter((line) => /: warning /.test(line)).length;
  row("`tsc -b` / `oxlint`", `${tsc.seconds.toFixed(1)} s${tsc.status ? " (errors)" : ""} / ${lint.seconds.toFixed(1)} s (${warnings} warnings)`);
}

// CI on master, via gh: run times of the latest commits' checks, and the production deploy runs.
const slug = git("remote", "get-url", "origin").match(/github\.com[/:]([^/]+\/[^/.]+)/)?.[1] ?? "moosylog/glide4rmk";
const gh = (route, jq) => run("gh", ["api", route, "--jq", jq]).out.trim();
const secs = (jq) => `((${jq}) | (fromdateiso8601))`;
const commits = gh(`repos/${slug}/commits?per_page=6`, ".[].sha").split("\n").filter(Boolean);
const times = {};
for (const commit of commits) {
  const lines = gh(`repos/${slug}/commits/${commit}/check-runs`, `.check_runs[] | select(.status == "completed" and .conclusion == "success") | "\\(.name)\\t\\(${secs(".completed_at")} - ${secs(".started_at")})"`);
  for (const line of lines.split("\n").filter(Boolean)) {
    const [name, seconds] = line.split("\t");
    (times[name] ??= []).push(Number(seconds));
  }
}
const range = (name) => (times[name] ? `${Math.min(...times[name])} to ${Math.max(...times[name])} s` : "n/a");
const deploys = gh(`repos/${slug}/actions/workflows/deploy.yml/runs?per_page=5`, `.workflow_runs[] | select(.conclusion == "success") | ${secs(".updated_at")} - ${secs(".run_started_at")}`).split("\n").filter(Boolean).map(Number);
row("CI on `master` (latest 6 commits, successful runs)", `check ${range("check")}; e2e ${range("e2e")}; WASM clients ${range("wasm")}; production deploy by hand ${deploys.length ? `${Math.min(...deploys)} to ${Math.max(...deploys)} s` : "n/a"}`);

// Churn of the last 30 commits (a shallow clone is deepened first).
if (git("rev-parse", "--is-shallow-repository") === "true") run("git", ["fetch", "--depth=60", "origin", "master"]);
const log = git("log", "-30", "--name-only", "--format=@@%H").split("@@").filter(Boolean).map((block) => block.split("\n").slice(1).filter(Boolean));
const touched = {};
for (const files of log) for (const file of files) touched[file] = (touched[file] ?? 0) + 1;
const ranked = Object.entries(touched).sort((a, b) => b[1] - a[1]);
const docsChurn = ranked.filter(([file]) => file.startsWith("docs/")).slice(0, 4).map(([file, n]) => `\`${file}\` in ${n}`);
const codeChurn = ranked.filter(([file]) => file.startsWith("src/") && !isTest(file)).slice(0, 2).map(([file, n]) => `\`${file.replace("src/", "")}\` ${n}`);
const last12 = log.slice(0, 12).map((files) => files.length);
const recent = git("rev-list", "--count", "--since=14.days", "HEAD");
row("Churn, last 30 commits", `${docsChurn.join(", ")}; most changed code: ${codeChurn.join(", ")}; ${recent} commits in 14 days; files per commit in the last 12: median ${median(last12)}, from ${Math.min(...last12)} to ${Math.max(...last12)}`);

// Docs: ADRs, pages, todo items, pages naming a layer's folder.
const docs = walk("docs").filter((file) => file.endsWith(".md"));
const adrs = docs.filter((file) => /^docs\/adr\/\d{4}-/.test(file)).length;
const todoLines = readFileSync("docs/todo.md", "utf8").split("\n").filter((line) => /^\d+\. /.test(line));
const todoText = readFileSync("docs/todo.md", "utf8");
const parked = todoText.includes("## Parked") ? todoText.split("## Parked")[1].split("\n").filter((line) => /^\d+\. /.test(line)).length : 0;
const named = Object.keys(layers).sort((a, b) => b.length - a.length).map((layer) => {
  const pattern = new RegExp(`(^|[^\\w])${layer}/`);
  return [layer, docs.filter((file) => pattern.test(readFileSync(file, "utf8"))).length];
}).sort((a, b) => b[1] - a[1]);
row("Docs", `${adrs} ADRs, ${docs.length} pages (\`docs/**/*.md\`, ADRs included), ${todoLines.length} todo items (${parked} parked); pages naming a layer's folder: ${named.map(([layer, n]) => `\`${layer}/\` ${n}`).join(", ")}`);
