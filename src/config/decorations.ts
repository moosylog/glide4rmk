// A layout file's key decorations (ADR 0094): the colours, label, picture and
// note GLIDE gives a key. MoErgo JSON keeps each in its binding, as
// `"decoration": { "background", "color", "label", "icon", "description" }`, where GLIDE and MoErgo's
// editor write it; the converter does not carry them, so they are read from and
// put back into the file's text here. TOML has no such field: a TOML file keeps
// them as one comment line (config/file-notes.ts), `# decorations = "<json>"`.
// Pure text work on the renderer's output.

import type { ConfigFormat, ImportNote } from "./document";
import { noteFromFile, withNote } from "./file-notes";
import { bindingOffsets } from "../model/boards/binding-order";
import { cleanDecoration, readDecorations, writeDecorations, noDecorations, type Decorations, type KeyDecoration } from "../model/decorations";

type Layers = unknown[][];

function layersOf(json: unknown): Layers | undefined {
  const layers = (json as { layers?: unknown } | null)?.layers;
  return Array.isArray(layers) && layers.every(Array.isArray) ? (layers as Layers) : undefined;
}

/** The decorations a file gives its keys; none when it gives none. */
export function decorationsFromFile(text: string, format: ConfigFormat): Decorations {
  if (format === "toml") return readDecorations(noteFromFile(text, format, "decorations"));
  let layers: Layers | undefined;
  try {
    layers = layersOf(JSON.parse(text));
  } catch {
    return noDecorations;
  }
  const found: Record<string, KeyDecoration> = {};
  layers?.forEach((layer, index) => {
    const offsets = bindingOffsets(layer.length);
    if (!offsets) return;
    layer.forEach((binding, key) => {
      const decoration = cleanDecoration((binding as { decoration?: unknown } | null)?.decoration);
      if (decoration) found[`${index}.${offsets[key]}`] = decoration;
    });
  });
  return found;
}

/** The file with exactly these decorations (and no field or line when there are none). */
export function withDecorations(text: string, format: ConfigFormat, decorations: Decorations): string {
  if (format === "toml") return withNote(text, format, "decorations", writeDecorations(decorations));
  const json = JSON.parse(text) as unknown;
  const layers = layersOf(json);
  if (!layers) return text;
  layers.forEach((layer, index) => {
    const offsets = bindingOffsets(layer.length);
    if (!offsets) return;
    layer.forEach((binding, key) => {
      if (typeof binding !== "object" || binding === null) return;
      const { decoration: _old, ...rest } = binding as Record<string, unknown>;
      const decoration = decorations[`${index}.${offsets[key]}`];
      layer[key] = decoration ? { ...rest, decoration } : rest;
    });
  });
  const indent = text.match(/^\{\s*\n([ \t]+)/)?.[1] ?? (text.includes("\n") ? 2 : 0);
  return JSON.stringify(json, null, indent) + (text.endsWith("\n") ? "\n" : "");
}

/** One note for the keys whose GLIDE decoration a converted import (to the other board) leaves behind; none otherwise. */
export function decorationNotes(text: string, format: ConfigFormat, converted: boolean): ImportNote[] {
  if (!converted) return [];
  const lost = Object.keys(decorationsFromFile(text, format)).length;
  if (lost === 0) return [];
  const [keys, loses, it] = lost === 1 ? ["key", "loses", "it"] : ["keys", "lose", "them"];
  return [{ approximated: true, location: undefined, message: `${lost} ${keys} ${loses} the color or label GLIDE gave ${it}: they stay with the board they were made for.` }];
}
