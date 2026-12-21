// The round trip on one session (ADR 0012, 0093): read the image, change one key,
// plan the difference, write it, read it back, then put the key back. It uses only
// the session interface, so the same run goes against a simulated board, a real
// keyboard (recorded with `recordRun`) and a replayed transcript.

import { sameValue } from "../model/deep-equal";
import type { KeyAction } from "../model/wire";
import type { RynkSession } from "../session/types";
import { planSync, storedItems } from "./plan";
import { readImage, type ImageFeatures } from "./read";
import { syncTo } from "./write";

const key = (code: string): KeyAction => ({ Single: { Key: { Hid: code as never } } });
const PROBES = [key("A"), key("B")];

export interface RoundTripResult {
  /** Flash items the change stored. */
  stored: number;
  /** Flash items putting the key back stored. */
  restored: number;
}

/** Changes the first key of the first layer, checks the keyboard holds it, and puts it back.
 *  Fails with what differs when a read-back is not what was written. */
export async function runRoundTrip(session: RynkSession, features: ImageFeatures): Promise<RoundTripResult> {
  const { num_cols: cols } = await session.device.capabilities();
  const before = await readImage(session, features);
  const probe = PROBES.find((one) => !sameValue(one, before.layers[0]![0])) ?? PROBES[0]!;
  const want = { ...before, layers: before.layers.map((cells, layer) => (layer === 0 ? [probe, ...cells.slice(1)] : cells)) };

  const steps = planSync(before, want, cols);
  if (steps.length === 0) throw new Error("the round trip planned nothing for a changed key");
  const sent = await syncTo(session, before, want, features);
  if (!sameValue(sent.readback.layers[0]![0], probe)) throw new Error("the keyboard does not hold the key that was written");

  const back = await syncTo(session, sent.readback, before, features);
  if (planSync(back.readback, before, cols).length > 0) throw new Error("the keyboard does not hold the key that was put back");
  return { stored: storedItems(steps), restored: back.stored };
}
