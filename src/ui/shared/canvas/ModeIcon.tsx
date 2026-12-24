// An icon for each touchpad mode, in GLIDE's line style (its Move and Scroll
// icons, and ones in the same hand for RMK's other modes): on the mode
// choices in the window and inside the pad on the canvas.

import type { PointingModeKind } from "../../../model/pointing";

const ARROW = "M5 3l6 16 2-7 7-2z";

export function ModeIconPaths({ kind }: { kind: PointingModeKind }) {
  switch (kind) {
    case "Cursor":
      return <path d={ARROW} />;
    case "Scroll":
      return <path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4" />;
    case "Sniper":
      return (
        <>
          <circle cx="12" cy="12" r="7" />
          <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
        </>
      );
    case "Caret":
      return <path d="M9 4h6M9 20h6M12 4v16" />;
    case "Drag":
      return <path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3" />;
    case "Press":
      return (
        <>
          <circle cx="12" cy="12" r="8" />
          <circle cx="12" cy="12" r="3" fill="currentColor" />
        </>
      );
    case "Keypad":
      return (
        <>
          <rect x="9" y="3" width="6" height="6" rx="1" />
          <rect x="3" y="15" width="6" height="6" rx="1" />
          <rect x="9" y="15" width="6" height="6" rx="1" />
          <rect x="15" y="15" width="6" height="6" rx="1" />
        </>
      );
    case "CursorRemap":
      return <path d={`${ARROW}M15 17h6M18 14l3 3-3 3`} />;
  }
}

export function ModeIcon({ kind, className }: { kind: PointingModeKind; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <ModeIconPaths kind={kind} />
    </svg>
  );
}
