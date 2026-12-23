// The picture of each kind of behavior, as GLIDE's editor windows head them:
// a play button for a macro, crossing arrows for a tap pattern, two arrows for
// a conditional key, a stopwatch for tap timing.

import type { LibraryKind } from "../library";

const PATHS: Record<LibraryKind, string> = {
  macros: "M2.5 3h11v10h-11zM6.5 5.8 10 8l-3.5 2.2z",
  morse: "M2 4.5h2.5l7 7H14M2 11.5h2.5l2-2M9.5 6.5l2-2H14M12 2.5l2 2-2 2M12 9.5l2 2-2 2",
  forks: "M3 5.5h10M10.5 3 13 5.5M13 10.5H3M5.5 13 3 10.5",
  profiles: "M8 4a5 5 0 1 0 0 10A5 5 0 0 0 8 4zM8 6.5V9M6.5 2h3",
};

export function KindIcon({ kind, size = 16 }: { kind: LibraryKind; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={PATHS[kind]} />
    </svg>
  );
}
