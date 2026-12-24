// The mock backend: fully in-memory RynkSession implementations for demos
// and tests. Deliberately different simulated boards prove the UI renders
// purely from what a session reports — including one that advertises none of
// the optional lighting, pointing or split surfaces, one without lighting
// or Bluetooth at all, and one that knows only standard RMK's commands.

import type { SessionProvider } from "../types";
import { mockProvider } from "./board";
import { glove80Board } from "./glove80";
import { ortho60Board } from "./ortho60";
import { plain36Board } from "./plain36";
import { standard42Board } from "./standard42";
import { stub48Board } from "./stub48";

export const mockProviders: SessionProvider[] = [
  // The demo opens on Base, as a keyboard does. The board itself starts on
  // Lower, which the tests of unreached layers lean on.
  mockProvider({ ...glove80Board, initialDefaultLayer: 0 }),
  mockProvider(ortho60Board),
  mockProvider(stub48Board),
  mockProvider(plain36Board),
  mockProvider(standard42Board),
];
