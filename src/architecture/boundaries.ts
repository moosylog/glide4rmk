// Architecture boundaries, as code. The layering the foundation plan describes
// (docs/adr/0001-layering.md) is only real if a test fails when it is broken,
// so every rule here is checked against the actual imports of src/.
//
// Existing violations are recorded in boundaries.baseline.json and may only
// shrink: a new violation fails the test, and so does a baseline entry that
// has since been fixed (remove it by running the test with
// UPDATE_ARCH_BASELINE=1). That is the ratchet: the count can go down, never up.
//
// Pure on purpose: no file system access, so the rules can be tested on text.

export interface Violation {
  rule: string;
  /** Importing file, relative to the project root, e.g. `src/ui/App.tsx`. */
  from: string;
  /** Imported module, resolved and relative to the project root, no extension. */
  to: string;
}

export interface BoundaryRule {
  id: string;
  /** Why the rule exists; shown when it fails. */
  why: string;
  /** Whether `from` importing `to` breaks the rule. */
  breaks(from: string, to: string): boolean;
  /** Whether the rule also holds for test files (production code only otherwise). */
  tests?: boolean;
}

const LAYER_FOLDERS = new Set([
  "session", "config", "model", "layers", "firmware", "capabilities", "domain", "sync", "operations", "workbench", "ui", "vendor", "architecture",
]);

/** Top-level folder of a project-relative path: `src/ui/x.ts` is `ui`, and a
 *  file directly in `src/` is `app`. An import of a folder itself (`src/domain`,
 *  which resolves to its index) belongs to that folder. */
export function layerOf(path: string): string {
  const parts = path.split("/");
  if (parts[0] !== "src") return "outside";
  if (parts.length === 2 && LAYER_FOLDERS.has(parts[1])) return parts[1];
  return parts.length > 2 ? parts[1] : "app";
}

/** Below the workbench: everything the workbench may build on. */
const BELOW_WORKBENCH = ["session", "config", "model", "layers", "firmware", "capabilities", "domain", "sync", "operations"];
/** The pure parts of the write path: what an image is and how two compare. */
const PURE_SYNC = ["src/sync/image", "src/sync/items", "src/sync/patch", "src/sync/plan"];
/** The app's own layout and keyboard types (ADR 0129): `model/wire.ts` and its
 *  parts in `model/wire/`, which only it and each other import. */
const WIRE_SEAM = "src/model/wire";
const isWire = (path: string) => path === WIRE_SEAM || path.startsWith(`${WIRE_SEAM}/`);
/** The session's files that speak the protocol, with their tests: the only
 *  ones that import the package generated from RMK. */
const PROTOCOL_FILE = /^src\/session\/(link-[\w-]+|open-link|program-ops|lighting-rules|wasm|build-identity)(\.[\w.]+)?$/;
/** The test loader that compiles the WASM for Node (src/test/setup.ts). */
const WASM_LOADER = "src/test/wasm.ts";
const CORE_LAYERS = new Set([...BELOW_WORKBENCH, "workbench"]);
const BACKENDS = ["webhid", "webserial", "webbluetooth", "native", "native-ble", "offline", "mock"];

/** What a file in `src/ui` is (ADR 0125): `shared` in `src/ui/shared/`, `feature`
 *  in any other folder, `shell` when it sits in `src/ui/` itself. The app root,
 *  which opens the workbench, is above the shell and counts with it. */
export function uiKind(path: string): "shared" | "feature" | "shell" | null {
  if (layerOf(path) === "app") return "shell";
  if (layerOf(path) !== "ui") return null;
  if (path.startsWith("src/ui/shared/")) return "shared";
  return path.split("/").length > 3 ? "feature" : "shell";
}

export const BOUNDARY_RULES: BoundaryRule[] = [
  {
    id: "core-never-imports-ui",
    why: "Logic must run without the screen: session, config, model, layers, firmware, sync and the workbench never import ui or the app shell, nor do their tests.",
    breaks: (from, to) => CORE_LAYERS.has(layerOf(from)) && ["ui", "app"].includes(layerOf(to)),
    tests: true,
  },
  {
    id: "model-is-the-bottom-layer",
    why: "The model (ADR 0088) is plain data and pure functions: it imports only itself, never the session, the write path, the files, the capabilities or anything above them.",
    breaks: (from, to) =>
      layerOf(from) === "model" && layerOf(to) !== "model",
  },
  {
    id: "capabilities-are-self-contained",
    why: "The capability layer sits below everything that uses it: it imports nothing but itself, not the wire package, session, model or screens.",
    breaks: (from, to) => layerOf(from) === "capabilities" && layerOf(to) !== "capabilities",
  },
  {
    id: "domain-imports-only-model",
    why: "The domain layer reads from the model and nothing above or beside it: not the session, config, capabilities or screens.",
    breaks: (from, to) => layerOf(from) === "domain" && !["domain", "model"].includes(layerOf(to)),
  },
  {
    id: "domain-wire-only-in-sources",
    why: "Only the edge table (src/domain/sources.ts) knows the protocol's action shapes; the rest of the domain is free of the wire package.",
    breaks: (from, to) =>
      layerOf(from) === "domain" && from !== "src/domain/sources.ts" && (to.startsWith("src/vendor/") || isWire(to)),
  },
  {
    id: "ui-never-imports-wire-types",
    why: "Screens speak domain types, not one protocol's wire types: nothing under src/ui imports the generated Rynk package or model/wire.ts (model/action-types.ts, model/lighting-types.ts and model/device-state.ts name what screens use).",
    breaks: (from, to) => layerOf(from) === "ui" && (to.startsWith("src/vendor/rynk-wasm") || isWire(to)),
  },
  {
    id: "wire-types-through-the-seam",
    why: "Rynk changes with RMK: only the session's protocol files import the generated package, so a type that takes another shape is translated there and nothing else changes (ADR 0129); everything else, the simulated boards and tests included, takes its types from model/wire.ts, never from a part of it.",
    breaks: (from, to) =>
      (to.startsWith("src/vendor/rynk-wasm") && !PROTOCOL_FILE.test(from) && from !== WASM_LOADER) ||
      (to.startsWith(`${WIRE_SEAM}/`) && !isWire(from.replace(/\.tsx?$/, ""))),
    tests: true,
  },
  {
    id: "sync-uses-the-session-interface",
    why: "The write path (src/sync, ADR 0012) works for every keyboard: it uses the session interface, never a transport or a simulated board.",
    breaks: (from, to) =>
      layerOf(from) === "sync" && BACKENDS.some((b) => to === `src/session/${b}` || to.startsWith(`src/session/${b}/`)),
  },
  {
    id: "operations-are-pure",
    why: "An operation (ADR 0019) is image in, image out: it builds only on the model, the reference graph, the layer planners and the image's pure parts, never on a session, a reader or a writer.",
    breaks: (from, to) =>
      layerOf(from) === "operations" &&
      !["operations", "model", "domain", "layers"].includes(layerOf(to)) &&
      !PURE_SYNC.includes(to),
  },
  {
    id: "operations-above-the-write-path",
    why: "Operations sit between the write path and the workbench: the layers below them never import them.",
    breaks: (from, to) => BELOW_WORKBENCH.includes(layerOf(from)) && layerOf(from) !== "operations" && layerOf(to) === "operations",
  },
  {
    id: "core-below-the-workbench",
    why: "The workbench (ADR 0017) sits on the core layers and below the screens: nothing it builds on imports it.",
    breaks: (from, to) => BELOW_WORKBENCH.includes(layerOf(from)) && layerOf(to) === "workbench",
  },
  {
    id: "workbench-uses-the-session-interface",
    why: "The workbench writes to every keyboard the same way: through the session interface, never a transport or a simulated board.",
    breaks: (from, to) =>
      layerOf(from) === "workbench" && BACKENDS.some((b) => to === `src/session/${b}` || to.startsWith(`src/session/${b}/`)),
  },
  {
    id: "ui-never-imports-backends",
    why: "Screens never reach a transport or simulated backend directly; they use the session interface.",
    breaks: (from, to) =>
      layerOf(from) === "ui" && BACKENDS.some((b) => to === `src/session/${b}` || to.startsWith(`src/session/${b}/`)),
  },
  {
    id: "lighting-never-imports-keymap",
    why: "Keymap and lighting import each other one way (ADR 0125): the keymap's canvas and editor show the lights, and lighting stands on its own. What both use is a shared part (src/ui/shared); what puts the two together is shell.",
    breaks: (from, to) => from.startsWith("src/ui/lighting/") && to.startsWith("src/ui/keymap/"),
  },
  {
    id: "shared-parts-stand-alone",
    why: "Shared parts (src/ui/shared: the kit, icons, words, the workbench context, the canvas) are what every feature builds on (ADR 0125): they import no feature and no shell. What one needs from a feature is either shared too, or handed to it by the feature.",
    breaks: (from, to) => uiKind(from) === "shared" && ["feature", "shell"].includes(uiKind(to) ?? ""),
  },
  {
    id: "features-never-import-the-shell",
    why: "The shell (the files in src/ui itself: Workbench, TopBar, BoardEditor) puts the features together (ADR 0125): a feature never imports it, so it can be shown, tested and changed without the rest.",
    breaks: (from, to) => uiKind(from) === "feature" && uiKind(to) === "shell",
  },
];

const IMPORT_RE =
  /(?:\bimport|\bexport)\s+(?:type\s+)?(?:[^"'`;]*?\s+from\s+)?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g;

/** Module specifiers a source text imports (static, re-exported and dynamic). */
export function importSpecifiers(source: string): string[] {
  const found: string[] = [];
  for (const match of source.matchAll(IMPORT_RE)) found.push(match[1] ?? match[2]);
  return found;
}

function normalize(path: string): string {
  const out: string[] = [];
  for (const part of path.split("/")) {
    if (part === "" || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

/** A relative specifier resolved against its importer, without extension;
 *  `undefined` for packages (react, vite, ...). */
export function resolveSpecifier(from: string, specifier: string): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const dir = from.split("/").slice(0, -1).join("/");
  return normalize(`${dir}/${specifier}`).replace(/\.(tsx?|jsx?|css|json|wasm)$/, "");
}

const isTest = (path: string) => /\.test\.(ts|tsx)$/.test(path);

/** Whether a file is source the rules apply to: production code, and tests
 *  for the rules that say so. */
function isChecked(path: string): boolean {
  return (
    /^src\/.*\.(ts|tsx)$/.test(path) &&
    !path.startsWith("src/vendor/") &&
    !path.startsWith("src/architecture/")
  );
}

/** Every rule violation in the given files (path to source text), sorted. */
export function findViolations(files: Record<string, string>): Violation[] {
  const violations: Violation[] = [];
  for (const [from, source] of Object.entries(files)) {
    if (!isChecked(from)) continue;
    for (const specifier of importSpecifiers(source)) {
      const to = resolveSpecifier(from, specifier);
      if (to === undefined) continue;
      for (const rule of BOUNDARY_RULES) {
        if (isTest(from) && !rule.tests) continue;
        if (rule.breaks(from, to)) violations.push({ rule: rule.id, from, to });
      }
    }
  }
  return violations.sort((a, b) => key(a).localeCompare(key(b)));
}

export const key = (v: Violation): string => `${v.rule} ${v.from} -> ${v.to}`;

/** Compare violations with the baseline: what is new and what was fixed. */
export function compareWithBaseline(
  violations: Violation[],
  baseline: string[],
): { added: string[]; fixed: string[] } {
  const now = new Set(violations.map(key));
  const before = new Set(baseline);
  return {
    added: [...now].filter((k) => !before.has(k)).sort(),
    fixed: [...before].filter((k) => !now.has(k)).sort(),
  };
}
