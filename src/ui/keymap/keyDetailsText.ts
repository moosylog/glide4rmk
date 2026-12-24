// What the Friendly tabs of the Details windows share (ADR 0041): sections of
// sentences, left out when empty, and their Markdown. Key details words its own
// report as GLIDE does (keyFriendly.ts, ADR 0115). Pure: words come from the
// caller.

import type { Action, KeyAction } from "../../model/action-types";
import type { KeyReport } from "../../workbench/key-report";
import type { TermId } from "../shared/terms";
import { morseProfileSummary } from "../shared/morse-profile";

export interface DetailsWords {
  term: (id: TermId) => string;
  /** One of a library kind ("Tap pattern", "Fork"), in the voice shown. */
  kind: (kind: "morse" | "macros" | "forks" | "profiles") => string;
  describe: (action: KeyAction) => string;
  describeAction: (action: Action) => string;
  layer: (layer: number) => string;
  /** A key by its place: its address, else row and column. */
  where: (row: number, col: number) => string;
}

export interface DetailsSection {
  title: string | null;
  lines: string[];
}

const MAX_LISTED = 8;

export function listed(lines: string[]): string[] {
  return lines.length > MAX_LISTED ? [...lines.slice(0, MAX_LISTED), `and ${lines.length - MAX_LISTED} more`] : lines;
}

export function behaviorLine(used: KeyReport["behaviors"][number], words: DetailsWords): string {
  const kind = words.kind(used.kind === "morse" ? "morse" : used.kind === "macro" ? "macros" : used.kind === "fork" ? "forks" : "profiles");
  const own = used.name ?? `${kind} ${used.index}`;
  const named = used.name ? `${kind} ${own}` : own;
  if (used.kind === "fork") return `${named}: ${words.describe(used.fork.positive_output)} when its condition holds`;
  if (used.kind === "profile" && used.profile) return `${named}: ${morseProfileSummary(used.profile, words.term)}`;
  return named;
}

/** The sections as Markdown: what Copy gives on the Friendly tab. */
export function sectionsMarkdown(sections: readonly DetailsSection[]): string {
  return sections.map((section) => [...(section.title ? [`## ${section.title}`] : []), ...section.lines.map((line, i) => (section.title || i > 0 ? `- ${line}` : line))].join("\n")).join("\n\n");
}
