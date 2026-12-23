// The box on a choice that is on or off: ticked when on, so it does not read
// as a button that does something once.

export function CheckMark({ on }: { on: boolean }) {
  return (
    <svg className="size-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="4" />
      {on && <path d="M8 12.5l3 3 5-6" />}
    </svg>
  );
}
