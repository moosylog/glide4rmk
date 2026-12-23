// The panel below the keyboard, as in GLIDE: what is being edited and its
// slots on the left, then the column of tabs and the open tab's content. The
// key editor and the combo editor share it.
// With the Key editor preference on Side it is a column beside the keyboard,
// its parts stacked as on a narrow screen, the tabs in rows over the content.

import type { CSSProperties, ReactNode } from "react";
import { cx } from "../kit";
import { KeyPreview } from "../canvas/KeyPreview";
import type { KeyGlyph } from "../labels";
import { PREFERENCES, usePreference } from "../preferences";
import { BoltIcon, BrushIcon, CloseIcon, KeymapIcon, LayersIcon, LightingIcon, PencilIcon, SlidersIcon } from "../icons";
import { TAB_GROUPS, type EditorTab } from "./editorTabs";
import { TabColumn } from "./TabColumn";
import { useTerms, type TermId } from "../terms";

const TABS: Record<EditorTab, { label: TermId; Icon: (props: { size?: number }) => ReactNode }> = {
  pick: { label: "editor.tab.pick", Icon: KeymapIcon },
  layer: { label: "editor.tab.layer", Icon: LayersIcon },
  behaviors: { label: "editor.tab.behaviors", Icon: SlidersIcon },
  appearance: { label: "editor.tab.appearance", Icon: PencilIcon },
  all: { label: "lights.tab.effects", Icon: LightingIcon },
  key: { label: "lights.tab.key", Icon: BrushIcon },
  status: { label: "lights.tab.status", Icon: BoltIcon },
};

/** The editor's parts stacked, as on a narrow screen and beside the keyboard. */
const STACKED = {
  side: "flex w-full shrink-0 flex-col gap-4 border-b border-line p-6",
} as const;

/** On a phone, a left column that takes as little height as it can. */
const TIGHT = "max-sm:gap-2 max-sm:p-3";

/** The tabs as rows, one per group with its heading at the left, where the panel
 *  is stacked. On a wide screen below the keyboard they are a column (COLUMN),
 *  each heading over its tabs, that scrolls by its own triangles (TabColumn.tsx). */
const TAB_BOX = "flex w-full shrink-0 flex-col border-b border-line bg-raised";
const TAB_LIST = "flex w-full flex-col gap-1 px-2 py-1.5";
const GROUP = "flex w-full items-center gap-2";
const HEADING = "w-16 shrink-0 text-caption leading-tight font-semibold text-faint";
const TABS_IN_GROUP = "grid min-w-0 flex-1 grid-cols-3 gap-1";
const COLUMN = {
  box: "lg:min-h-0 lg:w-[84px] lg:border-r lg:border-b-0",
  list: "lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:py-2 lg:[scrollbar-width:none]",
  group: "lg:flex-col lg:gap-0.5",
  line: "lg:pt-1",
  heading: "lg:w-full lg:text-center",
  tabs: "lg:flex lg:w-full lg:flex-none lg:flex-col lg:gap-0.5",
  tab: "lg:min-h-0 lg:gap-0.5 lg:py-1",
} as const;

/** Whether the editor sits beside the keyboard (wide screens only). */
export function useEditorBeside(): boolean {
  return usePreference(PREFERENCES.keyEditorSide) === "right";
}

/** The panel's frame at its resizable size: its height below the keyboard, its
 *  width beside it (a column on narrow screens either way). */
function Frame({ size, className, children }: { size: number; className: string; children: ReactNode }) {
  const beside = useEditorBeside();
  return (
    <section
      style={{ "--editor-size": `${size}px` } as CSSProperties}
      className={cx(
        "flex shrink-0 bg-panel max-lg:h-auto max-lg:border-t max-lg:border-line",
        beside ? "lg:w-(--editor-size) lg:flex-col lg:overflow-y-auto lg:border-l lg:border-line" : "lg:h-(--editor-size) lg:border-t lg:border-line",
        className,
      )}
    >
      {children}
    </section>
  );
}

/** A line pointing at the keyboard, centred in what is left of its column. */
export function EditorPrompt({ children }: { children: ReactNode }) {
  return <p className="flex flex-1 items-center justify-center py-6 text-center text-ui font-semibold text-mute">{children}</p>;
}

export function EditorPanel({
  size,
  side,
  tightSide,
  tabs,
  tab,
  onTab,
  children,
}: {
  /** Height below the keyboard, width beside it (px). */
  size: number;
  /** The left column: what is edited and its slots. */
  side: ReactNode;
  /** Less room round the left column on a phone, so the tabs under it stay on screen. */
  tightSide?: boolean;
  tabs: readonly EditorTab[];
  tab: EditorTab;
  onTab: (tab: EditorTab) => void;
  /** The content of the open tab. */
  children: ReactNode;
}) {
  const beside = useEditorBeside();
  const term = useTerms();
  const groups = TAB_GROUPS.map((group) => ({ heading: term(group.heading), ids: group.tabs.filter((id) => tabs.includes(id)) })).filter((group) => group.ids.length > 0);
  const tabButton = (id: EditorTab) => {
    const { Icon } = TABS[id];
    return (
      <button
        key={id}
        type="button"
        role="tab"
        aria-selected={tab === id}
        onClick={() => onTab(id)}
        className={cx(
          "flex min-h-11 min-w-0 shrink-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-1 text-center text-caption leading-tight font-semibold transition-colors",
          !beside && COLUMN.tab,
          tab === id ? "bg-accent-fill text-on-accent shadow-lg" : "text-mute hover:bg-hover hover:text-ink",
        )}
      >
        <Icon size={16} />
        {term(TABS[id].label)}
      </button>
    );
  };
  return (
    <Frame size={size} className={cx("min-h-0 max-lg:flex-col", !beside && "overflow-hidden")}>
      <div className={cx(STACKED.side, tightSide && TIGHT, !beside && "lg:w-[360px] lg:overflow-y-auto lg:border-r lg:border-b-0")}>
        {side}
      </div>
      {tabs.length > 0 && (
        <TabColumn
          column={!beside}
          selected={tab}
          className={cx(TAB_BOX, !beside && COLUMN.box)}
          listClassName={cx(TAB_LIST, !beside && COLUMN.list)}
        >
          {groups.map(({ heading, ids }, index) => (
            <div key={heading} role="group" aria-label={heading} className={cx(GROUP, index > 0 && "border-t border-line-strong pt-1", !beside && COLUMN.group, !beside && index > 0 && COLUMN.line)}>
              <span aria-hidden="true" data-tab-heading className={cx(HEADING, !beside && COLUMN.heading)}>
                {heading}
              </span>
              <div className={cx(TABS_IN_GROUP, !beside && COLUMN.tabs)}>{ids.map(tabButton)}</div>
            </div>
          ))}
        </TabColumn>
      )}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div className={cx("flex min-h-0 min-w-0 flex-1 flex-col px-6 pt-4 pb-4", beside ? "max-lg:max-h-[420px] max-lg:overflow-y-auto" : "overflow-y-auto max-lg:max-h-[420px]")}>
          {children}
        </div>
      </div>
    </Frame>
  );
}

/** The heading of the left column: a cap with the glyph, a title, a line under it, and Done. */
export function EditorHeading({
  glyph,
  title,
  detail,
  onDone,
  doneLabel,
}: {
  /** The key's face, drawn as on the keyboard (canvas/KeyPreview.tsx). */
  glyph: KeyGlyph;
  title: string;
  detail: ReactNode;
  onDone: () => void;
  doneLabel: string;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-md border-2 border-accent bg-cap">
        <KeyPreview glyph={glyph} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-ui leading-5 font-semibold text-ink">{title}</div>
        <div className="text-small leading-4 font-medium text-mute">{detail}</div>
      </div>
      <button
        type="button"
        onClick={onDone}
        aria-label={doneLabel}
        title={doneLabel}
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-faint hover:bg-hover hover:text-ink"
      >
        <CloseIcon size={11} />
      </button>
    </div>
  );
}
