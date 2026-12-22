// The Lights panel's bar for the effects: it shows only when something was
// picked and not applied, and stays in view under a long tab.

import { useApplyLabel } from "../draft/useApplyLabel";
import { ApplyBar, ErrorBanner } from "../kit";
import type { EffectsDraft } from "../properties/useEffectsDraft";
import { useTerms } from "../terms";

export function EffectsApply({ fx }: { fx: EffectsDraft }) {
  const term = useTerms();
  const applyLabel = useApplyLabel("controls");
  if (!fx.dirty && !fx.error) return null;
  return (
    <div className="sticky -bottom-4 flex flex-col gap-2 bg-panel py-2">
      {fx.error && <ErrorBanner message={fx.error} />}
      {fx.dirty && (
        <ApplyBar
          compact
          busy={fx.busy}
          apply={{ label: applyLabel, disabled: fx.busy, onClick: () => void fx.apply() }}
          discard={{ label: term("lighting.revert"), onClick: fx.revert }}
        />
      )}
    </div>
  );
}
