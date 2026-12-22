// "Dark keys | Light keys" beside the Lights board: the keycaps it is drawn
// with, kept in this browser.

import { Segmented } from "../kit";
import { PREFERENCES, usePreference } from "../preferences";
import { useTerms } from "../terms";

export function LitKeysSwitch() {
  const term = useTerms();
  const keys = usePreference(PREFERENCES.litKeys);
  return (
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
  );
}
