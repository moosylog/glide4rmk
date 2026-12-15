// The layout file formats by name and extension, for menus, reports and file
// names: kept apart from the file converter (`document.ts`) so naming a
// format does not load it (todo 77).

import type { ConfigFormat } from "./document";

export const FORMAT_LABEL: Record<ConfigFormat, string> = {
  toml: "TOML",
  "moergo-json": "MoErgo JSON",
};

export const FORMAT_EXTENSION: Record<ConfigFormat, string> = {
  toml: "toml",
  "moergo-json": "json",
};
