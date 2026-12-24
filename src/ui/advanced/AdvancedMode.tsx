// The Behaviors area's screens: All your behaviors, each
// behavior kind's list (morse, macros, forks, profiles) and the keymap-wide transforms. The area shell
// draws the section tabs and decides which sections the firmware offers
// (src/ui/shared/areas.ts), so each screen here renders without a nav of its own.

import { TransformsTab } from "./TransformsTab";
import { AllBehaviors } from "../behaviors/AllBehaviors";
import { KindList } from "../behaviors/KindList";

export type AdvancedSectionId = "morse" | "macros" | "forks" | "profiles" | "transforms" | "usage";

export function AdvancedSection({ section }: { section: AdvancedSectionId }) {
  switch (section) {
    case "morse":
      return <KindList kind="morse" />;
    case "macros":
      return <KindList kind="macros" />;
    case "forks":
      return <KindList kind="forks" />;
    case "profiles":
      return <KindList kind="profiles" />;
    case "transforms":
      return <TransformsTab nav={null} />;
    case "usage":
      return <AllBehaviors />;
  }
}
