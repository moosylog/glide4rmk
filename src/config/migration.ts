import type { ExtensionCatalog, ImportNote, RuntimeSnapshot } from "./document";
import { emptyBehaviors, parseDocument, renderDocument } from "./document";
import { WHOLE_ITEMS } from "../sync/kinds";
import { boardForMatrix } from "../model/boards/transfer";
import { boardForSnapshot, transferSnapshot } from "./snapshot-transfer";
import type { MoErgoBoard } from "../model/boards/transfer";
import type { KeyMapping } from "../model/boards/transfer-edits";
import { profileById } from "../model/boards/profiles";

export interface MigrationDraft {
  text: string;
  target: MoErgoBoard;
  notes: ImportNote[];
}

/** Make a standalone peer-board document without carrying destination state. */
export function migrationDraft(
  source: RuntimeSnapshot,
  catalog: ExtensionCatalog,
  /** The person's own key mapping; the built-in one when left out. */
  mapping?: KeyMapping,
): MigrationDraft {
  const board = boardForSnapshot(source);
  // Each board's profile names where its layouts migrate to (model/boards/).
  const from = profileById(board.id);
  const to = from?.documents?.migrationTarget && profileById(from.documents.migrationTarget.id);
  if (!from || !to) throw new Error(`No migration is registered for the ${board.name}.`);
  const target = boardForMatrix(to.matrix.rows, to.matrix.cols);
  const empty: RuntimeSnapshot = {
    ...source,
    rows: target.rows,
    cols: target.cols,
    layers: source.layers.map(() => Array.from(
      { length: target.rows * target.cols },
      (_, offset) => target.physical.has(`${Math.floor(offset / target.cols)},${offset % target.cols}`)
        ? "Transparent" as const : "No" as const,
    )),
    lighting: undefined,
    behaviors: undefined,
    pointing: undefined,
  };
  const result = transferSnapshot(source, target.rows, target.cols, empty, undefined, mapping);
  result.snapshot.bluetooth_name = undefined;
  const notes = [...result.notes];
  // A board without built-in trackpads gets none of their settings: its touchpads are modules a layout turns on.
  if (!to.addOns?.some((place) => place.kind === "pointing" && place.builtIn)) {
    if (result.snapshot.pointing) {
      notes.push({ location: "Pointing", message: `${from.name} trackpad settings are omitted on ${to.name}.`, approximated: false });
      result.snapshot.pointing = undefined;
    }
    // So do the parts that work with a pointing device (sync/kinds).
    const behaviors = result.snapshot.behaviors as Record<string, unknown[] | undefined> | undefined;
    for (const { needs, file } of WHOLE_ITEMS) {
      if (needs !== "pointing" || file?.section !== "behaviors" || !behaviors?.[file.key]?.length) continue;
      const title = `${file.noun[0].toUpperCase()}${file.noun.slice(1)}s`;
      notes.push({ location: title, message: `${from.name}: ${file.name} are omitted on ${to.name}.`, approximated: false });
      behaviors[file.key] = undefined;
    }
  }
  result.snapshot.behaviors ??= emptyBehaviors();
  const text = renderDocument(result.snapshot, catalog, "toml");
  parseDocument(text, catalog);
  return { text, target: target.id, notes };
}
