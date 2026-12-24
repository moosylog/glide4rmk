// What the io answers: a refusal says why, in a word a caller can act
// on (`reason`) as well as a sentence for the person (`message`); an accepted
// change says where it went: the layout file, the draft (until Send) or the
// keyboard. WebMCP, Flows, tests and the screens read the same answer. Pure.

import type { GuardFinding } from "../domain";
import type { SchemaProblem } from "../model/schema";

/** Why Guard said no: the change breaks a reference, the person said no, or nobody was there to ask. */
export type GuardReason = "stopped" | "rejected" | "unanswered";

/** Why a change was refused. Guard's reasons, and: something else is being
 *  written (`busy`); the keyboard or the file has no such thing (`unsupported`);
 *  the keyboard changed it and keeps its own (`conflict`); it is locked (`locked`); the keyboard stopped
 *  answering (`linkClosed`); there is nothing to do (`nothing`, as Undo with no
 *  step); the change itself does not fit (`invalid`); the keyboard refused or failed (`failed`). */
export type RefusalReason = GuardReason | "busy" | "unsupported" | "conflict" | "locked" | "linkClosed" | "nothing" | "invalid" | "failed";

export interface Refusal {
  ok: false;
  reason: RefusalReason;
  message: string;
  /** Guard said no (ADR 0011); `findings`: what it found. */
  guarded?: true;
  findings?: readonly GuardFinding[];
  /** The input did not fit its schema (`invalid`): the field that is wrong, and why. */
  input?: SchemaProblem;
}

/** Where an accepted change went. */
export type ChangeDestination = "file" | "draft" | "keyboard";

/** The answer to a change: where it went, or why it was refused. `notes`: what
 *  an operation says the person should look at (renamed, skipped …). */
export type IoWriteResult = { ok: true; went: ChangeDestination; notes?: string[] } | Refusal;

/** The answer to a call that changes nothing kept (Draft or Live, a read, Guard's judgement). */
export type IoResult = { ok: true; notes?: string[] } | Refusal;

export function refused(reason: RefusalReason, message: string): Refusal {
  return { ok: false, reason, message };
}

/** The refusal while Send is writing. */
export const SENDING: Refusal = refused("busy", "the draft is being sent");

/** Where a change made now goes: a file's to the file, a keyboard's to the draft in Draft and to the keyboard in Live. */
export function destinationOf(offline: boolean, draft: boolean): ChangeDestination {
  return offline ? "file" : draft ? "draft" : "keyboard";
}
