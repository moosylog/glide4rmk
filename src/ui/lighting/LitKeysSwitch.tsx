// "Dark caps | Light caps" beside the board while a light tab is open: the
// keycaps it is drawn with, kept in this browser.

import { Segmented } from "../shared/kit";
import { PREFERENCES, usePreference } from "../shared/preferences";
import { useTerms } from "../shared/terms";

export function LitKeysSwitch() {
  const term = useTerms();
  const keys = usePreference(PREFERENCES.litKeys);
  return (
    <div role="group" aria-label={term("lights.keycaps")} title={term("lights.keycaps")}>
      <Segmented
        layout="fit"
        className="h-9 bg-raised shadow-2xl"
        items={[
          { value: "dark", label: term("lights.darkKeys") },
          { value: "light", label: term("lights.lightKeys") },
        ]}
        value={keys}
        onChange={(value) => PREFERENCES.litKeys.set(value as "dark" | "light")}
      />
    </div>
  );
}
