// A theme as a little picture of the editor in its colours: Settings' theme
// cards and the theme editor's preview.

export function Swatch({ colors: [bg, panel, key, accent] }: { colors: readonly [string, string, string, string] }) {
  return (
    <span className="flex h-10 w-full overflow-hidden rounded-md border border-line" style={{ background: bg }} aria-hidden>
      <span className="w-1/4" style={{ background: panel }} />
      <span className="flex flex-1 items-center justify-center gap-1">
        {[key, key, accent].map((color, i) => (
          <span key={i} className="size-3 rounded-sm" style={{ background: color }} />
        ))}
      </span>
    </span>
  );
}
