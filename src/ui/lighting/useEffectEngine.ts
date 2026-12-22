// The firmware's effect code (config/effect-frames.ts), loaded when a screen
// first draws an effect; null while it loads, and `failed` when it cannot.

import { useEffect, useState } from "react";
import { loadEffectEngine, type EffectEngine } from "../../config/effect-frames";

export function useEffectEngine(): { engine: EffectEngine | null; failed: boolean } {
  const [state, setState] = useState<{ engine: EffectEngine | null; failed: boolean }>({ engine: null, failed: false });
  useEffect(() => {
    let gone = false;
    loadEffectEngine().then(
      (engine) => !gone && setState({ engine, failed: false }),
      () => !gone && setState({ engine: null, failed: true }),
    );
    return () => void (gone = true);
  }, []);
  return state;
}
