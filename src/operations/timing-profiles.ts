// A tap-hold timing profile by its name, as a Flow sets one: the profile with
// that name gets this timing, or a new one is made in the first free slot. The
// timing is the whole profile: a field left out follows the keyboard's
// default. Its schema checks field names and values, so a script that spells
// one wrong is told which. Pure.

import type { MorseProfile } from "../model/action-types";
import { emptyMorseProfile } from "../model/slots";
import { MORSE_PROFILE } from "../model/item-schemas";
import { about, object, text } from "../model/schema";
import { createBehavior, setBehavior } from "./behaviors";
import type { Operation } from "./types";

export const setTimingProfile: Operation<{ name: string; timing: MorseProfile }> = {
  name: "set_timing_profile",
  description: "Gives the tap-hold timing profile with this name this timing, or adds one with it in the first free slot.",
  input: object({
    name: about(text(), "The profile's name, which tap-hold keys use."),
    timing: about(MORSE_PROFILE, "Its timing, the whole profile: a field left out follows the keyboard's default."),
  }),
  run(image, { name, timing }, facts) {
    const value: MorseProfile = { ...emptyMorseProfile(), ...timing };
    const slot = (image.morseProfiles ?? []).find((entry) => entry?.name === name.trim())?.index;
    return slot === undefined
      ? createBehavior.run(image, { kind: "profiles", value, name: name.trim() }, facts)
      : setBehavior.run(image, { kind: "profiles", slot, value }, facts);
  },
};
