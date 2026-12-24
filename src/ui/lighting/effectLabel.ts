// An effect's name as a person reads it. The Custom effect runs what RGB Studio
// loaded (ADR 0050), which is marked experimental wherever it is met.

import { PROGRAM_EFFECT } from "../../model/lighting/program-format";
import type { TermLookup } from "../shared/terms";

export const effectLabel = (term: TermLookup, name: string): string =>
  name === PROGRAM_EFFECT ? term("studio.experimentalName", { name }) : name;
