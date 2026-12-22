// The Lights panel's effect choices for a test: the Effects tab over one set of
// picks (ui/lighting/LightsEditor.tsx).

import { LightsEffectsTab } from "../ui/lighting/LightsEffectsTab";
import { useEffectsDraft } from "../ui/properties/useEffectsDraft";

export function LightsEffects() {
  const fx = useEffectsDraft();
  return <LightsEffectsTab fx={fx} />;
}
