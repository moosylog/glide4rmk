// The top bar's "What do you want to do?", where GLIDE has it: left of Undo,
// a search icon with the question beside it. It opens the window
// (WhatYouWantWindow.tsx), loaded the first time it is opened.

import { lazy, Suspense } from "react";
import type { SectionId } from "../shared/areas";
import { SearchIcon } from "../shared/icons";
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
        aria-label={term("want.button")}
        title={term("want.buttonTitle")}
        className={cx(
          "flex shrink-0 cursor-pointer items-center gap-x-1.5 rounded-xl border px-2.5 py-1.5 text-body font-semibold text-mute transition-all hover:text-ink max-sm:px-2",
          open ? "border-accent bg-raised text-ink" : "border-line-strong hover:border-mute hover:bg-hover",
        )}
      >
        <SearchIcon size={15} className="shrink-0" />
        <span className="max-2xl:hidden">{term("want.button")}</span>
      </button>
      {open && (
        <Suspense fallback={null}>
          <WhatYouWantWindow sections={sections} />
        </Suspense>
      )}
    </>
  );
}
