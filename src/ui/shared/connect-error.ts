// Why a keyboard did not open, in words. Another version of Rynk says which side
// to update, and a key the app cannot read which one, in the voice the app speaks; any other failure in its own words.

import { errorMessage, UnreadableKeyError, VersionMismatchError } from "../../session/errors";
import type { TermLookup } from "./terms";

export function connectErrorWords(error: unknown, term: TermLookup): string {
  if (error instanceof UnreadableKeyError) return term("connect.unreadableKey");
  if (!(error instanceof VersionMismatchError)) return errorMessage(error);
  return term(error.keyboardIsOlder ? "connect.keyboardOlder" : "connect.appOlder", { keyboard: error.keyboard, app: error.app });
}
