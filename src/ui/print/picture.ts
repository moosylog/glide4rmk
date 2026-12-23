// Turning the drawn sheet into a picture (PNG): pure helpers. The page's SVG
// reads its colours from CSS variables, which a picture made from the SVG alone
// cannot see; they are written in first (ADR 0096).

/** `var(--name)` and `var(--name, fallback)` replaced by their values, however deep they nest. A double quote in a value becomes a single one: the value often lands inside an attribute. */
export function resolveCssVars(markup: string, lookup: (name: string) => string): string {
  const pattern = /var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*?))?\s*\)/g;
  let text = markup;
  for (let pass = 0; pass < 6 && pattern.test(text); pass++) {
    pattern.lastIndex = 0;
    text = text.replace(pattern, (_all, name: string, fallback?: string) =>
      (lookup(name).trim() || fallback?.trim() || "none").replaceAll('"', "'"),
    );
    pattern.lastIndex = 0;
  }
  return text;
}

/** "My layout" + "Base" -> "My_layout-Base.png": letters, digits, dots and dashes only. */
export function pictureFileName(...parts: string[]): string {
  const clean = parts
    .map((part) => part.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[^\p{L}\p{N}.-]+/gu, "_").replace(/^_+|_+$/g, ""))
    .filter(Boolean);
  return `${clean.join("-") || "layout"}.png`;
}

/** The size of a picture of a board: `width` pixels wide, as tall as the board's shape says (`viewBox` "x y w h"). */
export function pictureSize(viewBox: string, width: number): { width: number; height: number } {
  const [, , w, h] = viewBox.split(/\s+/).map(Number);
  return { width, height: w > 0 && h > 0 ? Math.round((width * h) / w) : width };
}
