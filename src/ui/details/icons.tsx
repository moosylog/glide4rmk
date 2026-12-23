// The Copy button's two pictures, on the app's icon grid.

const ICON = { width: 14, height: 14, viewBox: "0 0 16 16", fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

export function CopyIcon() {
  return (
    <svg {...ICON}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 5.5v-2A1.5 1.5 0 009 2H4a1.5 1.5 0 00-1.5 1.5v5A1.5 1.5 0 004 10h1.5" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg {...ICON}>
      <path d="M3 8.5l3.5 3.5L13 4.5" />
    </svg>
  );
}
