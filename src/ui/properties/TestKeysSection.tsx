// Properties → Test keys: the key tester, with what the keyboard is doing now
// folded under it.

import { MatrixTester } from "../device/MatrixTester";
import { LiveMode } from "../live/LiveMode";
import { useTerms } from "../shared/terms";
import { Fold } from "./Fold";

export function TestKeysSection() {
  const term = useTerms();
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      <MatrixTester />
      <Fold id="now" title={term("keyboard.doingNow")}>
        <LiveMode />
      </Fold>
    </div>
  );
}
