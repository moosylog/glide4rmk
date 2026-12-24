// What failed, as a value. The session layer reports six kinds of failure
// the rest of the app must tell apart, because each calls for a different
// reaction:
//
//   unsupported  the firmware lacks the command: a fact about the board, so the
//                feature is absent and retrying changes nothing
//   busy         the firmware's flash queue is full: nothing was applied, and
//                the same request is welcome again shortly
//   timeout      the keyboard did not answer: the link is closed
//   locked       the keyboard keeps this command until its unlock keys are held:
//                nothing was done, and this app cannot unlock it yet
//   unreadable   a key on the keyboard is of a kind the client cannot read
//   version      the keyboard speaks another version of Rynk: nothing works
//                until its firmware or this app is updated
//
// New codes arrive with their first real user, not ahead of it.
//
// The firmware's own wording (`UnknownCmd`, `Busy`) reaches us as plain text on
// a rejected request. `classifyError` is the one place that reads that text and
// turns it into a code; everything else asks for the code.

const LOCKED_WORDS = "the keyboard is locked, and GLIDE4RMK cannot unlock it yet";

export type SessionErrorCode = "unsupported" | "busy" | "timeout" | "locked" | "unreadable" | "version";

export class SessionError extends Error {
  readonly code: SessionErrorCode;

  constructor(code: SessionErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.code = code;
    this.name = "SessionError";
  }
}

/** A surface the firmware lacks. Real firmware answers `UnknownCmd`;
 *  feature-gated and simulated backends throw this to say the same thing. */
export class UnsupportedError extends SessionError {
  constructor(what: string, options?: ErrorOptions) {
    super("unsupported", `this firmware does not support ${what}`, options);
    this.name = "UnsupportedError";
  }
}

/** The keyboard is locked, so it does nothing of what was asked. The firmware
 *  answers `Locked`; a command it ignores while locked throws this instead. */
export class LockedError extends SessionError {
  constructor(options?: ErrorOptions) {
    super("locked", LOCKED_WORDS, options);
    this.name = "LockedError";
  }
}

/** The keyboard holds a key the client cannot read: standard RMK's sticky key
 *  (link-keys.ts). The start screen says it in the app's voice (ui/shared/connect-error.ts). */
export class UnreadableKeyError extends SessionError {
  constructor(options?: ErrorOptions) {
    super("unreadable", "a key on this keyboard is of a kind GLIDE4RMK cannot read, probably a sticky key", options);
    this.name = "UnreadableKeyError";
  }
}

/** The keyboard speaks another version of Rynk than this app, so no session
 *  opens. The screen says which of the two to update (ui/shared/connect-error.ts). */
export class VersionMismatchError extends SessionError {
  /** The versions each side speaks, as "0.3". */
  readonly keyboard: string;
  readonly app: string;
  /** Whether the keyboard's is the older of the two. */
  readonly keyboardIsOlder: boolean;

  constructor(keyboard: readonly [number, number], app: readonly [number, number], options?: ErrorOptions) {
    super("version", `the keyboard speaks Rynk ${keyboard.join(".")} and this app Rynk ${app.join(".")}`, options);
    this.name = "VersionMismatchError";
    this.keyboard = keyboard.join(".");
    this.app = app.join(".");
    this.keyboardIsOlder = keyboard[0] < app[0] || (keyboard[0] === app[0] && keyboard[1] < app[1]);
  }
}

const VERSION_WIRE = /firmware speaks v(\d+)\.(\d+), this tool speaks v(\d+)\.(\d+)/;

/** A failed handshake as a typed error where the two sides speak different
 *  versions (the client's `VersionMismatch`); any other failure as it is. */
export function handshakeError(error: unknown): unknown {
  const versions = error instanceof Error && error.name === "VersionMismatch" ? VERSION_WIRE.exec(error.message) : null;
  if (!versions) return error;
  const [keyMajor, keyMinor, appMajor, appMinor] = versions.slice(1).map(Number);
  return new VersionMismatchError([keyMajor, keyMinor], [appMajor, appMinor], { cause: error });
}

const UNSUPPORTED_WIRE = /UnknownCmd|Unimplemented|Unsupported|does not support/i;
const BUSY_WIRE = /\bBusy\b/;
const LOCKED_WIRE = /\bLocked\b/;
const SCENE_STYLE_FULL_WIRE = /\bSceneStyleFull\s*\{\s*capacity:\s*(\d+)\s*\}/;
const SCENE_FULL_WIRE = /\bSceneFull\s*\{\s*capacity:\s*(\d+)\s*\}/;

/** The code of a failure, or `undefined` when it is none of the known kinds
 *  (an ordinary failed request). */
export function classifyError(error: unknown): SessionErrorCode | undefined {
  if (error instanceof SessionError) return error.code;
  const message = error instanceof Error ? error.message : String(error);
  // The firmware's `Busy` and `Locked` arrive as a `Rejected` error from the client.
  if (error instanceof Error && error.name === "Rejected" && BUSY_WIRE.test(message)) return "busy";
  if (error instanceof Error && error.name === "Rejected" && LOCKED_WIRE.test(message)) return "locked";
  if (UNSUPPORTED_WIRE.test(message)) return "unsupported";
  return undefined;
}

/** A failure as text for a message: translates known wire rejections into plain
 *  words, else an `Error`'s message or the value as a string. */
export function errorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (classifyError(error) === "locked") return LOCKED_WORDS;
  const styleFull = SCENE_STYLE_FULL_WIRE.exec(raw);
  if (styleFull) {
    return `the layout uses more different lights than the keyboard's style pool of ${styleFull[1]} holds; reuse colors or effects across keys`;
  }
  const sceneFull = SCENE_FULL_WIRE.exec(raw);
  if (sceneFull) {
    return `the layout uses more scene cells than the keyboard's table of ${sceneFull[1]} holds; clear a layer's lights or light fewer keys`;
  }
  return raw;
}
