// The Appearance tab's icons in GLIDE's drawings: a 24px grid, a 2px round line.

function Drawn({ path, size = 14 }: { path: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  );
}

export function EyeIcon({ size }: { size?: number }) {
  return <Drawn size={size} path="M2.25 12s3.75-6.75 9.75-6.75S21.75 12 21.75 12s-3.75 6.75-9.75 6.75S2.25 12 2.25 12zM12 14.25a2.25 2.25 0 100-4.5 2.25 2.25 0 000 4.5z" />;
}

export function EyeOffIcon({ size }: { size?: number }) {
  return <Drawn size={size} path="M3 3l18 18M10.6 5.4A9.6 9.6 0 0112 5.25c6 0 9.75 6.75 9.75 6.75a17.6 17.6 0 01-3.1 3.9M6.3 6.3C3.8 8 2.25 12 2.25 12s3.75 6.75 9.75 6.75c1.6 0 3-.4 4.3-1.1M9.9 9.9a3 3 0 004.2 4.2" />;
}

export function PaintIcon({ size }: { size?: number }) {
  return <Drawn size={size} path="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a15.995 15.995 0 004.764-4.648l3.876-5.814a1.151 1.151 0 00-1.597-1.597L14.146 6.32a15.996 15.996 0 00-4.649 4.763m3.42 3.42a6.776 6.776 0 00-3.42-3.42" />;
}

export function RemoveIcon({ size }: { size?: number }) {
  return <Drawn size={size} path="M6 6l12 12M18 6L6 18" />;
}

export function EditIcon({ size }: { size?: number }) {
  return <Drawn size={size} path="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" />;
}

/** The tab's own, in the column of tabs. */
export function AppearanceIcon({ size }: { size?: number }) {
  return <Drawn size={size} path="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />;
}
