// The Lights panel's effect choices for a test: the All and Advanced tabs
// together over one unapplied pick, with its Apply bar (ui/lighting/LightsEditor.tsx
// shows one tab at a time).

import { EffectsApply } from "../ui/lighting/EffectsApply";
import { LightsAdvancedTab } from "../ui/lighting/LightsAdvancedTab";
import { LightsAllTab } from "../ui/lighting/LightsAllTab";
import { useEffectsDraft } from "../ui/properties/useEffectsDraft";

export function LightsEffects() {
  const fx = useEffectsDraft();
  return (
    <>
      <LightsAllTab fx={fx} />
      <LightsAdvancedTab fx={fx} />
      <EffectsApply fx={fx} />
    </>
  );
}
