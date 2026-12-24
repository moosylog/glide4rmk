// The Properties window's tabs under their two headings: a column beside the
// part on show, and on a phone rows that wrap under each heading.

import { PROPERTIES_GROUPS, tabTerm, type PropertiesTab } from "../../workbench/properties-tabs";
import { cx } from "../shared/cx";
import { SectionLabel } from "../shared/kit";
import { useTerms } from "../shared/terms";
import { ExperimentalTag } from "./ExperimentalTag";
import { leaveProperties, useUnsavedTimings } from "./store";

export function PropertiesNav({ offered, current }: { offered: readonly PropertiesTab[]; current: PropertiesTab }) {
  const term = useTerms();
  const unsavedTimings = useUnsavedTimings();
  return (
    <nav className="flex shrink-0 flex-col gap-2 overflow-y-auto border-line p-2 max-sm:border-b sm:w-56 sm:gap-4 sm:border-r">
      {PROPERTIES_GROUPS.map((group) => {
        const tabs = group.tabs.filter((tab) => offered.includes(tab));
        if (tabs.length === 0) return null;
        return (
          <div key={group.id} role="group" aria-label={term(`properties.group.${group.id}`)} className="flex flex-col gap-1">
            <SectionLabel>{term(`properties.group.${group.id}`)}</SectionLabel>
            <div className="flex gap-1 max-sm:flex-wrap sm:flex-col">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-current={tab === current ? "page" : undefined}
                  onClick={() => void leaveProperties(tab)}
                  className={cx(
                    "cursor-pointer rounded-lg px-3 py-2 text-left text-body font-semibold whitespace-nowrap transition-colors sm:py-2.5",
                    tab === current ? "bg-accent-fill text-on-accent" : "text-mute hover:bg-hover hover:text-ink",
                  )}
                >
                  {term(tabTerm(tab))}
                  {tab === "studio" && <ExperimentalTag />}
                  {tab === "options" && unsavedTimings && (
                    <span role="img" aria-label="Unsaved timings" className="ml-2 inline-block size-1.5 rounded-full bg-warn align-middle" />
                  )}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
