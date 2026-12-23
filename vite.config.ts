import { execFileSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { searchForWorkspaceRoot } from "vite";
import { configDefaults, defineConfig } from "vitest/config";

const projectRoot = fileURLToPath(new URL(".", import.meta.url));

// Which build a copied report came from: the commit Cloudflare or GitHub
// builds, else the checkout's; "local copy" outside git, as GLIDE says it.
function appBuild(): string {
  const commit = process.env.WORKERS_CI_COMMIT_SHA ?? process.env.GITHUB_SHA;
  if (commit) return commit.slice(0, 7);
  try {
    return execFileSync("git", ["rev-parse", "--short=7", "HEAD"], { cwd: projectRoot, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return "local copy";
  }
}

// `npm run wasm` materializes each of these as a symlink to the exact
// flake-pinned Nix output. Vite resolves the symlink before enforcing its
// serving boundary, so every one of those immutable outputs has to be allowed by
// name — miss one and its `.wasm` is served as a 403, which surfaces in the
// browser as the thoroughly unhelpful "Failed to execute 'compile' on
// 'WebAssembly': HTTP status code is not ok".
const wasmRoots = ["rynk-wasm", "moergo-config-wasm", "effects-wasm"].map((pkg) =>
  realpathSync(new URL(`./src/vendor/${pkg}`, import.meta.url)),
);

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  define: { __APP_BUILD__: JSON.stringify(appBuild()) },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "react",
              test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 20,
            },
            {
              name: "flows",
              test: /[\\/]src[\\/](operations[\\/]flows|workbench[\\/]flow)/,
              includeDependenciesRecursively: false,
              priority: 15,
            },
            {
              // The file converter and what only it serves: loaded when a file
              // is opened, saved or shown (todo 77, config/adapters.ts).
              name: "file-converter",
              test: /[\\/]src[\\/](config[\\/](document|transfer|migration|saved-check)\.ts|vendor[\\/]moergo-config-wasm[\\/]moergo_config_wasm\.js)/,
              includeDependenciesRecursively: false,
              priority: 15,
            },
            {
              name: "app-shared",
              minShareCount: 2,
              tags: ["$initial"],
              priority: 10,
            },
            {
              name: "workbench-shared",
              minShareCount: 2,
              includeDependenciesRecursively: false,
              priority: 5,
            },
          ],
        },
      },
    },
  },
  test: {
    alias: [{ find: /^react\/jsx-dev-runtime$/, replacement: fileURLToPath(new URL("./src/test/jsx-dev-runtime.ts", import.meta.url)) }],
    // tests/e2e is Playwright's (npm run e2e).
    exclude: [...configDefaults.exclude, "**/.worktrees/**", "tests/e2e/**"],
    // Both wasm modules loaded once per test file, as openBundle loads them
    // before any workbench opens in the app; simulated boards without latency.
    setupFiles: ["src/test/setup.ts"],
    // Todo 101. Vitest leaves one core to itself (one worker on 2 cores); the
    // test files are the work, so use every core. Threads start faster than
    // forked processes; isolation stays on (a shared module cache breaks the
    // stores and the wasm state). The transformed modules are kept on disk
    // (node_modules/.vite), so a second run does not transform again.
    pool: "threads",
    maxWorkers: availableParallelism(),
    experimental: { fsModuleCache: true },
  },
  server: {
    fs: {
      allow: [searchForWorkspaceRoot(projectRoot), ...wasmRoots],
    },
  },
});
