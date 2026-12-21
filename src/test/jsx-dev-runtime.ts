// Todo 101. In tests `react/jsx-dev-runtime` (vite.config.ts alias) is React's
// production element factory: the development one captures an Error stack for
// every element (about 12% of a screen test), which no test reads. React DOM
// stays the development build, so its warnings and `act` are unchanged.

import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const prod = require(require.resolve("react/package.json").replace("package.json", "cjs/react-jsx-runtime.production.js")) as {
  Fragment: symbol;
  jsx: (type: unknown, props: unknown, key?: unknown) => unknown;
};

export const Fragment = prod.Fragment;
export function jsxDEV(type: unknown, props: unknown, key?: unknown): unknown {
  return prod.jsx(type, props, key);
}
