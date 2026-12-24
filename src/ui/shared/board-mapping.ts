// The key mapping the person made for Convert (todo 33), kept in this
// browser per pair of boards. Nothing kept: the built-in map stands.

import { transferMap, type MoErgoBoard } from "../../model/boards/transfer";
import {
  mappingFromJson,
  mappingToJson,
  sameMapping,
  type KeyMapping,
} from "../../model/boards/transfer-edits";
import { readSetting, SETTING_KEYS, writeSetting } from "./settings";

/** The person's own mapping from `from` to `to`, or null when they have none. */
export const keptMapping = (from: MoErgoBoard, to: MoErgoBoard): KeyMapping | null =>
  mappingFromJson(readSetting(SETTING_KEYS.boardMapping(from, to)), from, to);

/** Keeps `mapping`; the built-in one (or null) keeps nothing, so it stays the built-in one. */
export function keepMapping(from: MoErgoBoard, to: MoErgoBoard, mapping: KeyMapping | null): void {
  const custom = mapping !== null && !sameMapping(mapping, transferMap(from));
  writeSetting(SETTING_KEYS.boardMapping(from, to), custom ? mappingToJson(mapping) : "");
}
