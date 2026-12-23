// The little Markdown a Details report writes, formatted as GLIDE shows its key
// report: headings, lists, a rule, paragraphs whose line breaks stay, bold,
// italic and code. Built as elements, never as HTML, so nothing a layout names
// can become markup.

import type { ReactNode } from "react";

function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*|^\*[^*]+\*$)/).map((piece, i) => {
    if (i % 2 === 0) return piece;
    if (piece.startsWith("`")) {
      return (
        <code key={i} className="rounded bg-hover px-1 font-mono">
          {piece.slice(1, -1)}
        </code>
      );
    }
    if (piece.startsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-ink">
          {piece.slice(2, -2)}
        </strong>
      );
    }
    return <em key={i}>{piece.slice(1, -1)}</em>;
  });
}

type Block = { kind: "heading" | "rule" | "list" | "text"; lines: string[] };

function blocksOf(text: string): Block[] {
  const blocks: Block[] = [];
  let open: Block | null = null;
  for (const line of text.split("\n")) {
    if (!line.trim()) {
      open = null;
      continue;
    }
    const kind = line.startsWith("## ") ? "heading" : line === "---" ? "rule" : line.startsWith("- ") ? "list" : "text";
    const value = kind === "heading" ? line.slice(3) : kind === "list" ? line.slice(2) : line;
    if (open && open.kind === kind && (kind === "list" || kind === "text")) open.lines.push(value);
    else blocks.push((open = { kind, lines: [value] }));
  }
  return blocks;
}

export function Markdown({ text, testId }: { text: string; testId: string }) {
  const blocks = blocksOf(text);
  return (
    <div className="flex flex-col gap-2 text-body leading-relaxed text-ink" data-testid={testId}>
      {blocks.map((block, i) => {
        const key = `${i}-${block.lines[0]}`;
        if (block.kind === "heading") {
          return (
            <h3 key={key} className="mt-2 border-b border-line pb-0.5 text-small font-semibold uppercase tracking-widest text-mute">
              {inline(block.lines[0])}
            </h3>
          );
        }
        if (block.kind === "rule") return <hr key={key} className="mt-2 border-line" />;
        if (block.kind === "list") {
          return (
            <ul key={key} className="list-disc pl-5">
              {block.lines.map((line, j) => (
                <li key={`${j}-${line}`}>{inline(line)}</li>
              ))}
            </ul>
          );
        }
        // The footer, under the rule, is quieter.
        return (
          <p key={key} className={blocks[i - 1]?.kind === "rule" ? "text-small text-faint" : undefined}>
            {block.lines.map((line, j) => (
              <span key={`${j}-${line}`} className="block">
                {inline(line)}
              </span>
            ))}
          </p>
        );
      })}
    </div>
  );
}
