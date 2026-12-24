// What a connected keyboard reports of its limits, from the connect-time read.

import { reportedLimits, type BoardLimits } from "../model/boards/limits";
import type { ConnectedBundle } from "../session/bundle";

export function bundleLimits(bundle: ConnectedBundle): Partial<BoardLimits> {
  return reportedLimits({
    caps: bundle.caps,
    morseProfiles: bundle.sizes.morseProfiles,
    holdTriggerKeys: bundle.sizes.holdTriggerPositions,
    lightRules: bundle.runtimeConditionalStatus?.capacity,
    sceneCells: bundle.sceneStatus?.capacity,
    sceneEffects: bundle.sceneStyleStatus?.capacity,
  });
}
