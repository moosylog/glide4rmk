// The top bar's "What do you want to do?", after Undo and Redo: always the
// question in words, with no icon, since it is not a search but the way for who
// does not know a feature's name. It opens the window (WhatYouWantWindow.tsx),
// loaded the first time it is opened.

import { lazy, Suspense } from "react";
import type { SectionId } from "../shared/areas";
import { cx } from "../shared/cx";
import { useTerms } from "../shared/terms";
import { openWhatYouWant, useWhatYouWantOpen } from "./store";

const WhatYouWantWindow = lazy(() => import("./WhatYouWantWindow").then((m) => ({ default: m.WhatYouWantWindow })));

export function WhatYouWantButton({ sections }: { sections: readonly SectionId[] }) {
  const term = useTerms();
  const open = useWhatYouWantOpen();
  return (
    <>
      <button
        type="button"
        data-testid="want-open"
        onClick={openWhatYouWant}
        aria-pressed={open}
        title={term("want.buttonTitle")}
        className={cx(
          "shrink-0 cursor-pointer rounded-xl border px-2.5 py-1.5 text-body font-semibold text-mute transition-all hover:text-ink",
          open ? "border-accent bg-raised text-ink" : "border-line-strong hover:border-mute hover:bg-hover",
        )}
      >
        {term("want.button")}
      </button>
      {open && (
        <Suspense fallback={null}>
          <WhatYouWantWindow sections={sections} />
        </Suspense>
      )}
    </>
  );
}
