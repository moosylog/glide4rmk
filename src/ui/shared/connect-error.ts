// Why a keyboard did not open, in words. Another version of Rynk says which side
// to update, in the voice the app speaks; any other failure in its own words.

import { errorMessage, VersionMismatchError } from "../../session/errors";
import type { TermLookup } from "./terms";

export function connectErrorWords(error: unknown, term: TermLookup): string {
  if (!(error instanceof VersionMismatchError)) return errorMessage(error);
  return term(error.keyboardIsOlder ? "connect.keyboardOlder" : "connect.appOlder", { keyboard: error.keyboard, app: error.app });
}
