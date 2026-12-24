// The key tester: poll the live key matrix and light up whatever is physically
// pressed, on the layout the keyboard reports. While it runs the window stays
// open and the keys pressed do nothing here, Esc included.

import { useEffect, useMemo, useState } from "react";
import { KeyboardCanvas } from "../shared/KeyboardCanvas";
import { useWorkbench } from "../shared/state";
import { useMatrixPoll } from "../shared/matrix-poll";
import { Button, Panel } from "../shared/kit";
import { useTerms } from "../shared/terms";
import { useHoldOpen } from "../properties/store";

/** A key is drawn at least this wide, so a big board scrolls sideways on a phone. */
const KEY_WIDTH = 48;

/** The keys typed during a test belong to the test: they press no button, move no focus and undo nothing. */
function useSwallowKeys(active: boolean): void {
  useEffect(() => {
    if (!active) return;
    const swallow = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("keydown", swallow, true);
    window.addEventListener("keyup", swallow, true);
    return () => {
      window.removeEventListener("keydown", swallow, true);
      window.removeEventListener("keyup", swallow, true);
    };
  }, [active]);
}

export function MatrixTester() {
  const { bundle } = useWorkbench();
  const term = useTerms();
  const cols = bundle.caps.num_cols;
  const [active, setActive] = useState(false);
  useHoldOpen(active);
  useSwallowKeys(active);
  const { pressed: indices, locked } = useMatrixPoll(active);
  // A locked keyboard says nothing of its keys: no test runs, rather than one where none lights up.
  useEffect(() => {
    if (locked) setActive(false);
  }, [locked]);
  const pressed = useMemo(() => new Set(indices), [indices]);

  return (
    <Panel className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant={active ? "outline" : "primary"} className="py-1" onClick={() => setActive((v) => !v)}>
          {active ? term("device.stopTest") : term("device.testMatrix")}
        </Button>
        {active && !locked && <span className="tnum text-body text-mute">{term("tester.down", { count: pressed.size })}</span>}
      </div>
      {locked ? (
        <p role="status" className="mt-2 text-body leading-relaxed text-danger">{term("device.lockedTest")}</p>
      ) : (
        <p className="mt-2 text-body leading-relaxed text-mute">{term("device.matrixTesterHint")}</p>
      )}
      <div data-testid="key-tester" className="canvas-well mt-3 overflow-x-auto rounded-xl border border-line-soft p-3">
        <div style={{ minWidth: cols * KEY_WIDTH }}>
          <KeyboardCanvas
            model={bundle.model}
            interactive={false}
            className="mx-auto max-h-72 w-full"
            decorFor={(key) => {
              const down = pressed.has(key.row * cols + key.col);
              return {
                glyph: key.label ? { text: key.label, dim: true } : undefined,
                highlight: down,
                fill: down ? "var(--color-accent)" : undefined,
              };
            }}
          />
        </div>
      </div>
    </Panel>
  );
}
