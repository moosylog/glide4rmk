// The Friendly view of the layer, combo and behavior Details windows: their
// sections, formatted (the Markdown of the same sections is what Copy gives).

import type { DetailsSection } from "../keymap/keyDetailsText";

export function Sections({ sections, testId }: { sections: readonly DetailsSection[]; testId: string }) {
  const bold = (line: string) =>
    line.split(/\*\*(.+?)\*\*/).map((part, i) =>
      i % 2 ? (
        <strong key={i} className="font-semibold text-ink">
          {part}
        </strong>
      ) : (
        part
      ),
    );
  return (
    <div className="flex flex-col gap-3 text-body leading-relaxed text-ink" data-testid={testId}>
      {sections.map((section, i) => (
        <section key={section.title ?? i} className="flex flex-col gap-1">
          {section.title && <h3 className="text-small font-semibold uppercase tracking-widest text-faint">{section.title}</h3>}
          {section.lines.map((line, j) => (
            <p key={`${i}-${j}`} className={section.title ? "pl-3" : undefined}>
              {bold(line)}
            </p>
          ))}
        </section>
      ))}
    </div>
  );
}
