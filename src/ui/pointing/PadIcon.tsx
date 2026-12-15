// GLIDE's touchpad icon: a pad with its button strip. In the window's title,
// the side panel's list, and inside a pad on the canvas whose settings are not read.

export function PadIconPaths() {
  return (
    <>
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M3 15h18" />
    </>
  );
}

export function PadIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
      <PadIconPaths />
    </svg>
  );
}
