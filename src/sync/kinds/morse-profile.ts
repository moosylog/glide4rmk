// A tap-hold timing profile: one item per profile slot, empty (null) where
// none is stored. A part some firmware lacks: compared only when both images hold it.

import { sameValue } from "../../model/deep-equal";
import type { MorseProfileEntry } from "../../model/wire";
import type { KeyboardImage } from "../image";
import { plural, replaced, type ItemRecord } from "./indexed";
import { MORSE_PROFILE_ENTRY } from "../../model/item-schemas";
import { nullable } from "../../model/schema";

export type MorseProfileItem = { kind: "morseProfile"; index: number };
/** A profile set, or deleted (null). */
export type MorseProfileStep = { kind: "morseProfile"; index: number; value: MorseProfileEntry | null };

const both = (from: KeyboardImage, to: KeyboardImage) => from.morseProfiles !== undefined && to.morseProfiles !== undefined;
const slot = (image: KeyboardImage, index: number) => image.morseProfiles?.[index] ?? null;

/** Profiles by slot, null where a slot is empty. */
export function profileSlots(capacity: number, entries: readonly MorseProfileEntry[]): (MorseProfileEntry | null)[] {
  const slots: (MorseProfileEntry | null)[] = Array.from({ length: capacity }, () => null);
  for (const entry of entries) slots[entry.index] = entry;
  return slots;
}

export const morseProfile = {
  kind: "morseProfile",
  description: "The tap-hold timing profiles, by slot: how long a key waits before it is a hold, and what else makes it one.",
  schema: () => nullable(MORSE_PROFILE_ENTRY),
  capability: "behaviors.profiles",
  key: ({ index }) => `morseProfile:${index}`,
  list: (from, to) => (both(from, to) ? to.morseProfiles!.map((_, index) => ({ kind: "morseProfile", index })) : []),
  // An empty slot is null, wherever the image holds the profiles.
  valueAt: (image, { index }) => (image.morseProfiles === undefined ? undefined : slot(image, index)),
  withValue: (image, { index }, value) => ({ ...image, morseProfiles: replaced(image.morseProfiles ?? [], index, value as MorseProfileEntry | null) }),
  // A profile is created before what uses it and deleted last.
  plan: (from, to) =>
    both(from, to)
      ? to.morseProfiles!.flatMap((value, index) =>
          sameValue(slot(from, index), value ?? null) ? [] : [{ phase: value ? "create" : "remove", step: { kind: "morseProfile", index, value: value ?? null } }],
        )
      : [],
  steps: ["morseProfile"],
  write: (session, { index, value }) => (value ? session.behavior.setProfile(value) : session.behavior.deleteProfile(index)),
  review: () => ({ area: "profiles" }),
  file: {
    section: "behaviors",
    keys: ["morse_profiles"],
    at: 1,
    name: "the tap-hold timing profiles",
    trimmed: true,
    // The profiles in use; a keyboard without profile slots keeps none.
    out: (image) => ({ morse_profiles: structuredClone((image.morseProfiles ?? []).filter((entry) => entry !== null)) }),
    into(image, { morse_profiles: value }, { limits }) {
      const entries = value as MorseProfileEntry[] | undefined;
      if (entries === undefined) return { image };
      const capacity = limits.sizes.morseProfiles ?? 0;
      const invalid = entries.find((entry) => entry.index >= capacity);
      if (invalid !== undefined) return { image, skipped: [`morse profiles (slot ${invalid.index}; this keyboard holds ${capacity} slots)`] };
      const before = image.morseProfiles;
      if (before === undefined) return { image };
      const slots = profileSlots(capacity, entries);
      const changed = slots.filter((entry, index) => !sameValue(before[index] ?? null, entry)).length;
      return changed === 0 ? { image } : { image: { ...image, morseProfiles: slots }, applied: [plural(changed, "morse profile")] };
    },
  },
} satisfies ItemRecord<MorseProfileItem, MorseProfileStep>;
