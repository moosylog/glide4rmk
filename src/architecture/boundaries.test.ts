import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BOUNDARY_RULES, compareWithBaseline, findViolations, importSpecifiers, key, layerOf, resolveSpecifier, uiKind } from "./boundaries";

const ROOT = new URL("../../", import.meta.url);
const BASELINE = new URL("boundaries.baseline.json", import.meta.url);

function readSources(dir = "src"): Record<string, string> {
  const files: Record<string, string> = {};
  for (const name of readdirSync(new URL(`${dir}/`, ROOT))) {
    const path = `${dir}/${name}`;
    if (statSync(new URL(path, ROOT)).isDirectory()) {
      if (name !== "node_modules" && path !== "src/vendor") Object.assign(files, readSources(path));
    } else if (/\.(ts|tsx)$/.test(name)) {
      files[path] = readFileSync(new URL(path, ROOT), "utf8");
    }
  }
  return files;
}

describe("the rules themselves", () => {
  it("finds static, type-only, re-exported, multi-line and dynamic imports", () => {
    const source = [
      'import { a } from "./a";',
      'import type { B } from "../b";',
      'export { c } from "./c";',
      "import {\n  d,\n  e,\n} from './d';",
      'import "./side-effect";',
      'const f = await import("./f");',
      'import React from "react";',
    ].join("\n");
    expect(importSpecifiers(source)).toEqual(["./a", "../b", "./c", "./d", "./side-effect", "./f", "react"]);
  });

  it("resolves relative specifiers and ignores packages", () => {
    expect(resolveSpecifier("src/ui/device/x.tsx", "../state")).toBe("src/ui/state");
    expect(resolveSpecifier("src/ui/x.tsx", "../vendor/rynk-wasm/rynk_wasm.js")).toBe("src/vendor/rynk-wasm/rynk_wasm");
    expect(resolveSpecifier("src/ui/x.tsx", "react")).toBeUndefined();
  });

  it("names the layer of a path", () => {
    expect(layerOf("src/ui/App.tsx")).toBe("ui");
    expect(layerOf("src/main.tsx")).toBe("app");
    expect(layerOf("src/domain")).toBe("domain"); // a folder import resolves to its index
    expect(layerOf("src/App")).toBe("app");
  });

  it("flags each kind of violation and nothing else", () => {
    const violations = findViolations({
      "src/config/x.ts": 'import { s } from "../ui/shared/state";',
      "src/ui/y.tsx": 'import type { K } from "../vendor/rynk-wasm/rynk_wasm";\nimport { m } from "../session/webhid";',
      "src/ui/ok.tsx": 'import { t } from "../session/types";',
      "src/ui/y.test.tsx": 'import { m } from "../session/webhid";',
      "src/capabilities/a.ts": 'import type { T } from "../model/keyboard";\nimport { u } from "./b";',
      "src/domain/graph.ts": 'import type { K } from "../model/wire";\nimport { s } from "../session/types";',
      "src/domain/sources.ts": 'import type { K } from "../model/wire";\nimport { c } from "../model/combos";',
    });
    expect(violations.map((v) => v.rule).sort()).toEqual([
      "capabilities-are-self-contained",
      "core-never-imports-ui",
      "domain-imports-only-model",
      "domain-wire-only-in-sources",
      "ui-never-imports-backends",
      "ui-never-imports-wire-types",
      "wire-types-through-the-seam",
    ]);
  });

  it("lets only the session's protocol files import the wire package", () => {
    const wire = 'import type { K } from "../vendor/rynk-wasm/rynk_wasm";';
    const violations = findViolations({
      "src/session/link-keymap.ts": wire,
      "src/session/link-session.session.test.ts": wire,
      "src/session/types.ts": wire,
      "src/session/mock/a.ts": 'import type { K } from "../../vendor/rynk-wasm/rynk_wasm";',
      "src/model/wire.ts": 'export type * from "./wire/keys";',
      "src/model/wire/lighting.ts": 'import type { K } from "./keys";',
      "src/model/e.ts": 'import type { K } from "./wire/keys";',
      "src/model/b.ts": wire,
      "src/sync/c.ts": wire,
      "src/workbench/d.test.ts": wire,
      "src/test/wasm.ts": 'import { initSync } from "../vendor/rynk-wasm/rynk_wasm";',
      "src/sync/ok.ts": 'import type { K } from "../model/wire";',
    });
    expect(violations.filter((v) => v.rule === "wire-types-through-the-seam").map((v) => `${v.rule} ${v.from}`).sort()).toEqual([
      "wire-types-through-the-seam src/model/b.ts",
      "wire-types-through-the-seam src/model/e.ts",
      "wire-types-through-the-seam src/session/mock/a.ts",
      "wire-types-through-the-seam src/session/types.ts",
      "wire-types-through-the-seam src/sync/c.ts",
      "wire-types-through-the-seam src/workbench/d.test.ts",
    ]);
  });

  it("keeps the model at the bottom: itself only", () => {
    const violations = findViolations({
      "src/model/a.ts": 'import type { S } from "../session/types";\nimport type { I } from "../sync";\nimport type { C } from "../capabilities";\nimport type { W } from "../workbench/state";',
      "src/model/wire.ts": 'export type * from "./wire/keys";',
      "src/model/ok.ts": 'import type { K } from "./wire";\nimport type { L } from "./lighting/rules";\nimport type { P } from "react";',
      "src/model/lighting/ok.ts": 'import type { K } from "../wire";',
      "src/sync/ok.ts": 'import type { K } from "../model/wire";',
    });
    expect(violations.filter((v) => v.rule === "model-is-the-bottom-layer").map((v) => `${v.from} -> ${v.to}`)).toEqual([
      "src/model/a.ts -> src/capabilities",
      "src/model/a.ts -> src/session/types",
      "src/model/a.ts -> src/sync",
      "src/model/a.ts -> src/workbench/state",
    ]);
  });

  it("keeps the workbench between the core layers and the screens", () => {
    const violations = findViolations({
      "src/workbench/a.ts": 'import { s } from "../ui/shared/state";\nimport { m } from "../session/mock/board";',
      "src/workbench/ok.ts": 'import { p } from "../sync";\nimport type { R } from "../session/types";',
      "src/sync/b.ts": 'import { w } from "../workbench";',
      "src/ui/ok.tsx": 'import { w } from "../workbench";',
    });
    expect(violations.map((v) => `${v.rule} ${v.from}`).sort()).toEqual([
      "core-below-the-workbench src/sync/b.ts",
      "core-never-imports-ui src/workbench/a.ts",
      "workbench-uses-the-session-interface src/workbench/a.ts",
    ]);
  });
});

describe("tests", () => {
  it("of the core layers never import the screens; other rules hold for production code only", () => {
    const violations = findViolations({
      "src/workbench/a.test.ts": 'import { openBundle } from "../ui/bundle";\nimport { m } from "../session/mock/board";',
      "src/config/b.test.ts": 'import { h } from "../test/harness";',
      "src/ui/c.test.tsx": 'import type { K } from "../model/wire";',
    });
    expect(violations.map((v) => `${v.rule} ${v.from}`)).toEqual(["core-never-imports-ui src/workbench/a.test.ts"]);
  });
});

describe("operations (ADR 0019)", () => {
  it("are pure, below the workbench and above the write path", () => {
    const violations = findViolations({
      "src/operations/ok.ts": 'import type { K } from "../sync/image";\nimport { p } from "../layers/management";\nimport { g } from "../domain";',
      "src/operations/reads.ts": 'import { readImage } from "../sync/read";\nimport { s } from "../session/types";',
      "src/operations/up.ts": 'import { w } from "../workbench";',
      "src/sync/down.ts": 'import { o } from "../operations";',
      "src/workbench/ok.ts": 'import { o } from "../operations";',
    });
    expect(violations.map((v) => `${v.rule} ${v.from}`).sort()).toEqual([
      "core-below-the-workbench src/operations/up.ts",
      "operations-above-the-write-path src/sync/down.ts",
      "operations-are-pure src/operations/reads.ts",
      "operations-are-pure src/operations/reads.ts",
      "operations-are-pure src/operations/up.ts",
    ]);
  });
});

describe("inside ui/ (ADR 0125)", () => {
  it("lets the keymap import lighting, never the reverse", () => {
    const violations = findViolations({
      "src/ui/keymap/ok.tsx": 'import { lightView } from "../lighting/lightView";',
      "src/ui/lighting/status/back.tsx": 'import { KeyEditor } from "../../keymap/KeyEditor";',
      "src/ui/lighting/ok.tsx": 'import { EditorPanel } from "../shared/EditorPanel";',
      "src/ui/lighting/ok.test.tsx": 'import { KeymapCenter } from "../keymap/KeymapCenter";',
    });
    expect(violations.map(key)).toEqual(["lighting-never-imports-keymap src/ui/lighting/status/back.tsx -> src/ui/keymap/KeyEditor"]);
  });

  it("tells the shared parts, the features and the shell apart", () => {
    expect(["src/ui/shared/kit.tsx", "src/ui/shared/canvas/keys.tsx", "src/ui/keymap/PickKey.tsx", "src/ui/lighting/rules/fields.tsx", "src/ui/Workbench.tsx", "src/App.tsx", "src/model/keyboard.ts"].map(uiKind)).toEqual([
      "shared", "shared", "feature", "feature", "shell", "shell", null,
    ]);
  });

  it("keeps features and shell out of the shared parts", () => {
    const violations = findViolations({
      "src/ui/shared/canvas/devices.tsx": 'import { PadDemo } from "../../pointing/PadDemo";',
      "src/ui/shared/save-download.ts": 'import { stopText } from "../guard/words";\nimport type { CrashScreen } from "../CrashScreen";',
      "src/ui/shared/ok.tsx": 'import { cx } from "./cx";\nimport type { KeyView } from "../../model/keyboard";\nimport { openWorkbench } from "../../workbench";',
      "src/ui/shared/canvas/ok.tsx": 'import { useTerms } from "../terms";',
      "src/ui/shared/ok.test.tsx": 'import { KeymapCenter } from "../keymap/KeymapCenter";',
    });
    expect(violations.map(key)).toEqual([
      "shared-parts-stand-alone src/ui/shared/canvas/devices.tsx -> src/ui/pointing/PadDemo",
      "shared-parts-stand-alone src/ui/shared/save-download.ts -> src/ui/CrashScreen",
      "shared-parts-stand-alone src/ui/shared/save-download.ts -> src/ui/guard/words",
    ]);
  });

  it("keeps the shell out of the features", () => {
    const violations = findViolations({
      "src/ui/keymap/up.tsx": 'import { TopBar } from "../TopBar";',
      "src/ui/behaviors/editor/up.tsx": 'const App = import("../../../App");',
      "src/ui/keymap/ok.tsx": 'import { Button } from "../shared/kit";\nimport { useLibrary } from "../behaviors/useLibrary";',
      "src/ui/TopBar.tsx": 'import { Workbench } from "./Workbench";\nimport { KeymapCenter } from "./keymap/KeymapCenter";',
    });
    expect(violations.map(key)).toEqual([
      "features-never-import-the-shell src/ui/behaviors/editor/up.tsx -> src/App",
      "features-never-import-the-shell src/ui/keymap/up.tsx -> src/ui/TopBar",
    ]);
  });
});

describe("architecture boundaries (ratchet)", () => {
  it("has no violation beyond the baseline, and the baseline holds nothing fixed", () => {
    const violations = findViolations(readSources());
    const keys = [...new Set(violations.map(key))].sort();

    if (process.env.UPDATE_ARCH_BASELINE) {
      writeFileSync(BASELINE, `${JSON.stringify(keys, null, 2)}\n`);
      return;
    }

    const baseline = JSON.parse(readFileSync(BASELINE, "utf8")) as string[];
    const { added, fixed } = compareWithBaseline(violations, baseline);
    const why = (k: string) => BOUNDARY_RULES.find((r) => k.startsWith(`${r.id} `))?.why ?? "";

    expect(
      added.map((k) => `${k}\n    ${why(k)}`),
      "New architecture violations. Fix them; do not add them to the baseline.",
    ).toEqual([]);
    expect(
      fixed,
      "These violations are fixed. Remove them from the baseline: UPDATE_ARCH_BASELINE=1 npx vitest run src/architecture",
    ).toEqual([]);
  });
});
