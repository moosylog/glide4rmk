// The limits a keyboard last reported, kept per board for its files (ADR 0123).

import { parseLimits, type BoardLimits } from "../model/boards/limits";
import type { ConnectedBundle } from "../session/bundle";
import { bundleLimits } from "../workbench/board-limits";
import { readSetting, SETTING_KEYS, writeSetting } from "./shared/settings";

export const keptLimits = (board: string): Partial<BoardLimits> | undefined => parseLimits(readSetting(SETTING_KEYS.boardLimits(board)));

/** Keeps a connected keyboard's limits; a file or a simulated board says nothing about a real one. */
export function keepLimits(bundle: ConnectedBundle): void {
  const { boardProfile, session } = bundle;
  if (!boardProfile || session.kind === "offline" || session.kind === "mock") return;
  writeSetting(SETTING_KEYS.boardLimits(boardProfile.id), JSON.stringify(bundleLimits(bundle)));
}
