// The file converter (moergo-config-wasm, 1.9 MB) loads when a file is opened,
// saved or shown, never on the keyboard's path (todo 77). From the page's
// entry, every import that runs (static, and every lazily loaded screen) is
// followed, except a dynamic import into the file path: `src/config/` (the
// board's file tools, config/adapters.ts) and `src/session/offline/` (a layout
// file opened without a keyboard). The converter must not be reached.

import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveSpecifier } from "./boundaries";
import { readSource } from "./sources";

const CONVERTER = "src/vendor/moergo-config-wasm/moergo_config_wasm";
const FILE_PATH = ["src/config/", "src/session/offline/"];

/** Imports that run: `import type` and `export type` are erased; with
 *  verbatimModuleSyntax, an import of only `{ type … }` names still loads its module. */
const RUNS =
  /(?:^|\n)\s*(?:import|export)\s+(?!type\s)(?:[^"'`;]*?\s+from\s+)?["']([^"']+)["']|\bimport\(\s*["']([^"']+)["']\s*\)/g;

const fileOf = (module: string): string | null =>
  [".ts", ".tsx", ".js", "/index.ts"].map((ext) => module + ext).find((path) => existsSync(new URL(`../../${path}`, import.meta.url))) ?? null;

/** Every module the keyboard's path loads, each with the module that loaded it first. */
function keyboardPath(entry: string): Map<string, string | null> {
  const loadedBy = new Map<string, string | null>([[entry, null]]);
  const queue = [entry];
  for (let module = queue.shift(); module !== undefined; module = queue.shift()) {
    const file = fileOf(module);
    if (!file || module.startsWith("src/vendor/")) continue;
    for (const [, staticSpecifier, dynamicSpecifier] of readSource(file).matchAll(RUNS)) {
      const to = resolveSpecifier(file, staticSpecifier ?? dynamicSpecifier);
      if (to === undefined || loadedBy.has(to)) continue;
      if (dynamicSpecifier && FILE_PATH.some((prefix) => to.startsWith(prefix))) continue;
      loadedBy.set(to, module);
      queue.push(to);
    }
  }
  return loadedBy;
}

function chain(loadedBy: Map<string, string | null>, module: string): string {
  const steps: string[] = [];
  for (let at: string | null | undefined = module; at; at = loadedBy.get(at)) steps.unshift(at);
  return steps.join(" → ");
}

describe("the file converter loads only for a file (todo 77)", () => {
  it("is not reached from the page's entry but through the file path", () => {
    const loaded = keyboardPath("src/main");
    expect(loaded.has("src/ui/Workbench"), "the walk reaches the open workbench").toBe(true);
    expect(loaded.has("src/session/mock/board"), "and the simulated boards").toBe(true);
    expect(loaded.has(CONVERTER) ? chain(loaded, CONVERTER) : null).toBeNull();
  });
});
