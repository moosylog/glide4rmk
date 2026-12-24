// The Friendly tab of Key details, as GLIDE's (core/zmk/keyReport.js): one line
// "Layer · key — what it does" (parts listed when the behavior has a name or
// does more than one thing), then On the key, Combos, Reached from and Notes,
// each only when it has something, and a footer. Markdown: the window shows it
// formatted and Copy gives it. Pure.

import type { KeyDecoration } from "../../model/decorations";
import { comboTitle } from "../../model/behavior-labels";
import { comboLayers } from "../../model/combos";
import { keyLightOf } from "../../model/lighting/key-light";
import { rgbToHex } from "../../model/lighting/color";
import type { ComboDefinition } from "../../model/action-types";
import type { KeyReport } from "../../workbench/key-report";
import { termFor, type TermId } from "../shared/terms";
import { comboWhat, keyParts, partText, whatLine, type PartsContext } from "./keyParts";

export interface FriendlyContext extends PartsContext {
  /** A key by its place, as support writes it: "LH C5R3". */
  where: (row: number, col: number) => string;
  combos: readonly ComboDefinition[];
  /** What the Guard window says about this key, in words. */
  notes: readonly string[];
  /** The app's build and the keyboard, for the footer. */
  build: string;
  keyboard: string;
}

const MAX_LISTED = 6;
const friendly = (id: TermId) => termFor(id, "friendly");
const DECORATION = ["appearance.label", "appearance.icon", "appearance.background", "appearance.color", "appearance.description"] as const;

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const code = (text: string) => `\`${text.replace(/`/g, "'")}\``;
const listed = (lines: string[]) => (lines.length > MAX_LISTED ? [...lines.slice(0, MAX_LISTED), `- and ${lines.length - MAX_LISTED} more`] : lines);

function lightLine(report: KeyReport): string[] {
  if (!report.light) return [];
  const light = keyLightOf(report.light.effect);
  if (light.kind === "off") return ["- **Light:** Off"];
  if (light.kind !== "color") return [];
  return [`- **Light:** ${rgbToHex(light.color).toUpperCase()}${light.effect === "Solid" ? "" : ` · ${light.effect}`}`];
}

export function keyFriendly(report: KeyReport, context: FriendlyContext): string {
  const head = `**${report.layer.name} · ${context.where(report.row, report.col)}**`;
  const info = keyParts(report.action, context);
  const out: string[] = [];
  if (info.title || info.parts.length > 1) {
    out.push(head);
    if (info.title) out.push(`Behavior ${code(info.title)}${info.description ? ` · ${info.description}` : ""}`);
    if (info.parts.length) out.push("", ...info.parts.map((p) => `- ${p.caption ? `**${capital(p.caption)}:** ` : ""}${partText(p)}`));
  } else {
    out.push(`${head} — ${whatLine(info)}`);
  }

  const section = (title: string, lines: string[]) => {
    if (lines.length) out.push("", `## ${title}`, ...lines);
  };
  section("On the key", [
    ...DECORATION.flatMap((id) => {
      const value = report.decoration?.[id.slice("appearance.".length) as keyof KeyDecoration];
      return value ? [`- **${friendly(id)}:** ${value}`] : [];
    }),
    ...lightLine(report),
  ]);
  section(
    friendly("section.combos"),
    listed(
      report.combos.map(({ index, combo }) => {
        const { keys, what } = comboWhat(combo, context, context.where);
        return `- ${code(comboTitle(context.labels, index))}: ${keys} → ${what}`;
      }),
    ),
  );
  section(
    friendly("details.reachedFrom"),
    listed(
      report.reachedFrom.map((from) => {
        if (!("combo" in from)) return `- **${context.names[from.layer] || `Layer ${from.layer}`}**, key ${context.where(from.row, from.col)} — ${whatLine(keyParts(from.action, context))}`;
        const combo = context.combos[from.combo];
        const on = (comboLayers(combo) ?? []).map((layer) => context.names[layer] || `Layer ${layer}`);
        const { keys, what } = comboWhat(combo, context, context.where);
        return `- **${on.join(", ") || "All layers"}**, combo ${code(comboTitle(context.labels, from.combo))}: ${keys} — ${what}`;
      }),
    ),
  );
  section("Notes", context.notes.map((note) => `- ${note}`));
  out.push("", "---", `*GLIDE4RMK ${context.build} · ${context.keyboard}*`);
  return out.join("\n");
}
