// Key and layer text as the layout file writes them (Key details' RMK view,
// ADR 0041, and the read-only code dock beside the canvas): cut from the file
// a save would write now. The renderer decides the text; this only picks pieces.

import { arrayEntries, keyToken, layerEntry, table } from "../config/toml-fragment";
import type { BehaviorKind } from "../model/behavior-labels";
import { comboIsEmpty } from "../model/combos";
import { layerName } from "../model/layer-names";
import { forkIsEmpty } from "../model/slots";
import { rynkNotation } from "../model/rynk-notation";
import type { KeyboardImage } from "../sync";
import type { KeyReport } from "./key-report";

/** The place of `index` among non-empty slots: how files without empty slots index it. */
export function filledIndex<T>(items: readonly T[], empty: (item: T) => boolean, index: number): number {
  return items.slice(0, index).filter((item) => !empty(item)).length;
}

/** A profile's `[behavior.morse.profiles.<name>]` table from a rendered TOML file. */
export function profileTable(text: string, name: string | null): string | null {
  if (!name) return null;
  return table(text, `behavior.morse.profiles.${name}`) ?? table(text, `behavior.morse.profiles.${JSON.stringify(name)}`);
}

/** One behavior's table cut from `text`, a rendered layout file. */
export function behaviorEntry(
  text: string,
  want: Pick<KeyboardImage, "forks">,
  kind: BehaviorKind,
  index: number,
  profileName: string | null = null,
): string | null {
  if (kind === "profiles") return profileTable(text, profileName);
  if (kind === "morse") return arrayEntries(text, "morse")[index] ?? null;
  if (kind === "macros") return arrayEntries(text, "macro")[index] ?? null;
  return arrayEntries(text, "fork")[filledIndex(want.forks, forkIsEmpty, index)] ?? null;
}

/** One combo's `[[combo]]` entry cut from `text`, a rendered layout file. */
export function comboEntry(text: string, want: Pick<KeyboardImage, "combos">, index: number): string | null {
  if (want.combos[index] && comboIsEmpty(want.combos[index])) return null;
  return arrayEntries(text, "combo")[filledIndex(want.combos, comboIsEmpty, index)] ?? null;
}

/** The heading line: the layer by name, the cell and the board's address. */
function heading(report: KeyReport): string {
  return `# ${report.layer.name} · row ${report.row}, column ${report.col}${report.address ? ` · ${report.address}` : ""}`;
}

/** Rynk's value of the key, for a board whose layouts are not files. */
export function keyAsRynk(report: KeyReport): string {
  return [heading(report), rynkNotation(report.action)].join("\n");
}

/** The key cut from `text`, a rendered layout file of this state. Entries a
 *  file writes in slot order (tap patterns, macros) are found by slot; combos
 *  and forks, written without their empty slots, by their place among the
 *  filled ones. */
export function keyFromFile(report: KeyReport, text: string, want: Pick<KeyboardImage, "combos" | "forks">): string {
  const token = keyToken(text, report.layer.index, report.offset);
  const parts = [[heading(report), token ?? rynkNotation(report.action)].join("\n")];
  for (const used of report.behaviors) {
    const kind: BehaviorKind =
      used.kind === "profile" ? "profiles" : used.kind === "morse" ? "morse" : used.kind === "macro" ? "macros" : "forks";
    const piece = behaviorEntry(text, want, kind, used.index, used.kind === "profile" ? used.name : null);
    if (piece) parts.push(piece);
  }
  for (const { index } of report.combos) {
    const piece = comboEntry(text, want, index);
    if (piece) parts.push(piece);
  }
  return parts.join("\n\n");
}

/** The open layer's `[[layer]]` entry cut from `text`, a rendered layout file
 *  of this state (with any `layer.*` sub-tables). Null when the file has no
 *  entry for that layer index. */
export function layerFromFile(text: string, layer: number): string | null {
  return layerEntry(text, layer);
}

/** Rynk's values for one layer, row by row, for a board whose layouts are not files. */
export function layerAsRynk(want: Pick<KeyboardImage, "layers" | "metadata">, cols: number, layer: number): string {
  const name = layerName(want.metadata.length > 0 ? want.metadata : null, layer);
  const actions = want.layers[layer] ?? [];
  const lines = [`# ${name}`];
  if (cols > 0) {
    for (let offset = 0; offset < actions.length; offset += cols) {
      lines.push(
        actions
          .slice(offset, offset + cols)
          .map((action) => rynkNotation(action))
          .join(" "),
      );
    }
  }
  return lines.join("\n");
}
