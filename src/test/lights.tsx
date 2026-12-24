// The Lights panel's effect choices for a test: the Effects tab over one set of
// picks, as the stacked panel shows them (ui/lighting/LightsEditor.tsx).

import { EffectControls } from "../ui/lighting/EffectControls";
import { LightsEffectsTab } from "../ui/lighting/LightsEffectsTab";
import { useEffectsDraft } from "../ui/properties/useEffectsDraft";

export function LightsEffects() {
  const fx = useEffectsDraft();
  return <LightsEffectsTab fx={fx} controls={<EffectControls fx={fx} />} />;
}
