// Live's writer for the lights as a whole (on or off, brightness, background)
// and the effects (effect, overlay, palette, value, speed, parameters): a pick
// goes to the keyboard at once. In Draft these wait in the draft like every
// other change (ADR 0103) and nothing here writes.
//
// A pick is still a commit to what you want, judged by Guard and one Undo step
// (`judgedEdit`, ADR 0126). The writer then brings the keyboard to what you want for these items only, through the one
// write path's planner and writer, read back: one write in flight, and never
// two within 250 ms (a quick second pick waits and sends the latest), so picks
// cost little flash. A write that fails puts them back as the keyboard holds
// them, and so does a value it reads back otherwise: a value is written once,
// never until the keyboard agrees.

import { differences, planSync, readSettings, valueAt, withValues, writePlan, type ItemKind, type KeyboardImage, type SyncItem } from "../sync";
import { errorMessage } from "../session/errors";
import type { IoContext } from "./io";
import type { IoWriteResult } from "./io-result";
import { readValues } from "./draft/base";
import { finished } from "../model/busy-state";
import { inDraft } from "../model/link-state";
import { sameValue } from "../model/deep-equal";

// The effect program goes with them, so the Custom effect is never chosen without the program it runs (ADR 0050).
const REALTIME_KINDS: ReadonlySet<ItemKind> = new Set(["lightingState", "extension", "extensionOverlay", "effectParam", "program"]);

/** The least time between two realtime writes, in milliseconds. */
const REALTIME_GAP_MS = 250;

const KEPT_ITS_OWN = "The keyboard kept its own setting, so that is what shows";

export interface RealtimeWriter {
  /** Has a pick written soon, once its edit (`judgedEdit`) is made; answers what the edit did. */
  follow(edit: Promise<IoWriteResult>): Promise<IoWriteResult>;
  /** Resolves once nothing is being judged, waiting or being written. */
  settled(): Promise<void>;
}

/** The realtime items where what you want differs from what the keyboard holds. */
function realtimeChanges(base: KeyboardImage, want: KeyboardImage): Array<{ item: SyncItem; value: unknown }> {
  return differences(base, want)
    .filter(({ item }) => REALTIME_KINDS.has(item.kind))
    .map(({ item, to }) => ({ item, value: to }));
}

export function realtimeWriter(
  context: Pick<IoContext, "session" | "getState" | "dispatch" | "cols">,
  wait: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): RealtimeWriter {
  const { session, getState, dispatch, cols } = context;
  let running: Promise<void> | null = null;
  let again = false;
  let last = -Infinity;
  const judging = new Set<Promise<unknown>>();

  /** Makes what you want of these items what the keyboard holds, in the pick's own Undo step. */
  function takeBack(items: ReadonlyArray<{ item: SyncItem }>) {
    if (items.length === 0) return;
    const { base, want } = getState();
    dispatch({ type: "commit", image: withValues(want, items.map(({ item }) => ({ item, value: valueAt(base, item) }))), join: true });
  }

  async function writeOnce(): Promise<boolean> {
    const state = getState();
    if (inDraft(state)) return false;
    const values = realtimeChanges(state.base, state.want);
    if (values.length === 0) return false;
    const gap = last + REALTIME_GAP_MS - Date.now();
    if (gap > 0) await wait(gap);
    // The latest value: what you want may have moved on while waiting.
    const now = getState();
    if (inDraft(now)) return false;
    const latest = realtimeChanges(now.base, now.want);
    if (latest.length === 0) return false;
    last = Date.now();
    try {
      await writePlan(session, planSync(now.base, withValues(now.base, latest), cols));
      const kinds = new Set(latest.map(({ item }) => item.kind));
      const params = [...new Set(latest.flatMap(({ item }) => (item.kind === "effectParam" ? [item.effect] : [])))];
      const [parts, lighting] = await Promise.all([
        readSettings(session, {
          scenesSupported: false,
          conditionalScenesSupported: false,
          pointingSupported: false,
          lightingOutputSupported: false,
          extension: kinds.has("extension"),
          extensionOverlay: kinds.has("extensionOverlay"),
          paramEffects: params,
          program: kinds.has("program"),
        }),
        kinds.has("lightingState") ? session.lighting.state() : Promise.resolve(undefined),
      ]);
      const { base } = getState();
      const effectParams = parts.effectParams ? { effectParams: { ...base.effectParams, ...parts.effectParams } } : {};
      dispatch({ type: "read", values: readValues(base, { ...base, ...parts, ...effectParams }) });
      if (lighting) dispatch({ type: "reported", part: { kind: "state", state: lighting } });
      // What the keyboard reports otherwise than written (lights "on" while a
      // layer wakes them) is taken as it is: writing it again changes nothing
      // and wears the flash.
      const held = getState();
      const otherwise = latest.filter(({ item, value }) => sameValue(valueAt(held.want, item), value) && !sameValue(valueAt(held.base, item), value));
      takeBack(otherwise);
      dispatch({ type: "busy", busy: { lightingError: otherwise.length > 0 ? KEPT_ITS_OWN : null } });
    } catch (error) {
      const message = errorMessage(error);
      dispatch({ type: "busy", busy: finished("lighting", message) });
      // Live has no draft to keep them in: put back what the keyboard holds.
      // A pick made while this write ran is not part of it: it stays, and is written next.
      takeBack(latest.filter(({ item, value }) => sameValue(valueAt(getState().want, item), value)));
      return false;
    }
    return true;
  }

  function schedule() {
    if (running) {
      again = true;
      return;
    }
    running = (async () => {
      do {
        again = false;
        while (await writeOnce()) {
          // Keep going while what you want moves on.
        }
      } while (again);
    })().finally(() => {
      running = null;
      // Asked for after the last check of `again`, before this ran.
      if (again) schedule();
    });
  }

  return {
    follow(edit) {
      const made = edit
        .then((result) => {
          if (result.ok) schedule();
          return result;
        })
        .finally(() => judging.delete(made));
      judging.add(made);
      return made;
    },
    async settled() {
      while (judging.size > 0 || running) await Promise.all([...judging, running]);
    },
  };
}
