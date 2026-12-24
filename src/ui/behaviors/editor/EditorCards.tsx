// The editor window's left column, GLIDE's: "Actions" with the wording pill,
// the behavior's own card (kept in sight), then its actions indented on a tree
// line, scrolling; rows of the editor's own (a macro's steps) and an add card
// under them. Cards marked `swap` have a grip.

import type { ReactNode } from "react";
import { cx } from "../../shared/cx";
import { ChevronRightIcon, GripIcon, PlusIcon, TrashIcon } from "../../shared/icons";
import { useTerms } from "../../shared/terms";
import { WordingPill } from "../../shared/WordingPill";
import type { CardSwap } from "./useCardSwap";

export interface EditorCard {
  id: string;
  /** The small caps word over it: its part ("Normally"), or the behavior's kind. */
  label?: ReactNode;
  /** What it does, in plain words. */
  value: ReactNode;
  sub?: ReactNode;
  /** The behavior itself: first, with its kind's icon; the others hang from it. */
  root?: boolean;
  /** A card that can go has a trash button. */
  onRemove?: () => void;
  /** It can swap what it does with another such card, by its grip. */
  swap?: boolean;
}

export interface EditorAdd {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  reason?: string;
}

function Card({ card, icon, selected, onSelect, swap }: { card: EditorCard; icon: ReactNode; selected: boolean; onSelect: () => void; swap: CardSwap | null }) {
  const term = useTerms();
  const target = swap?.over === card.id;
  return (
    <div
      data-card-id={card.id}
      className={cx(
        "group relative flex items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors",
        card.root ? "bg-panel" : "ml-5 bg-raised",
        target ? "border-dashed border-accent" : selected ? "border-accent bg-accent-dim/20" : "border-line hover:border-line-strong",
        swap?.from === card.id && "opacity-60",
      )}
    >
      {!card.root && <span aria-hidden className="pointer-events-none absolute -top-2.5 bottom-1/2 -left-3.5 w-3 rounded-bl-lg border-b-2 border-l-2 border-line" />}
      {card.root && card.label !== undefined && <span className="text-accent">{icon}</span>}
      {swap && card.swap && (
        <button
          type="button"
          data-grip={card.id}
          aria-label={term("editor.swapGrip")}
          title={term("editor.swapGrip")}
          onPointerDown={(event) => swap.start(event, card.id)}
          onKeyDown={(event) => swap.onKey(event, card.id)}
          className="-m-1 cursor-grab touch-none p-1 text-mute hover:text-ink"
        >
          <GripIcon size={14} />
        </button>
      )}
      <button type="button" aria-current={selected || undefined} onClick={onSelect} className="flex min-w-0 flex-1 cursor-pointer flex-col items-start text-left">
        {card.label !== undefined && <span className="w-full truncate text-caption font-semibold uppercase tracking-widest text-mute">{card.label}</span>}
        <span className="w-full truncate text-ui font-semibold text-ink">{card.value}</span>
        {card.sub && <span className="w-full truncate text-small text-mute">{card.sub}</span>}
      </button>
      {card.onRemove && (
        <button type="button" aria-label="Remove" onClick={card.onRemove} className="-m-1 cursor-pointer p-1 text-mute hover:text-danger">
          <TrashIcon size={14} />
        </button>
      )}
      <span className="text-mute sm:hidden">
        <ChevronRightIcon size={14} />
      </span>
    </div>
  );
}

export function EditorCards({
  cards,
  icon,
  selected,
  onSelect,
  swap,
  list,
  add,
  hidden,
}: {
  cards: readonly EditorCard[];
  /** The kind's icon, on the behavior's own card. */
  icon: ReactNode;
  selected: string;
  onSelect: (id: string) => void;
  swap: CardSwap | null;
  list?: ReactNode;
  add?: EditorAdd;
  /** On a phone, while a card's editor is open. */
  hidden: boolean;
}) {
  const term = useTerms();
  const draw = (card: EditorCard) => <Card key={card.id} card={card} icon={icon} selected={card.id === selected} onSelect={() => onSelect(card.id)} swap={swap} />;
  return (
    <div className={cx("flex min-h-0 flex-col border-line bg-well max-sm:w-full sm:w-80 sm:shrink-0 sm:border-r", hidden && "max-sm:hidden")}>
      <div className="flex shrink-0 flex-col gap-2 p-4 pb-2">
        <div className="mb-1 flex items-center">
          <span className="flex-1 text-caption font-semibold uppercase tracking-widest text-mute">{term("editor.actions")}</span>
          <WordingPill />
        </div>
        {cards.filter((card) => card.root).map(draw)}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pt-1 pb-4">
        {cards.filter((card) => !card.root).map(draw)}
        {list && <div className="ml-5 flex flex-col gap-2">{list}</div>}
        {add && (
          <button
            type="button"
            onClick={add.disabled ? undefined : add.onClick}
            aria-disabled={add.disabled || undefined}
            title={add.disabled ? add.reason : undefined}
            className={cx(
              "ml-5 flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong py-2 text-body font-semibold text-mute",
              add.disabled ? "opacity-40" : "cursor-pointer hover:text-ink",
            )}
          >
            <PlusIcon size={12} /> {add.label}
          </button>
        )}
        {swap && cards.filter((card) => card.swap).length > 1 && <p className="ml-5 text-small text-mute">{term("editor.dragToSwap")}</p>}
      </div>
    </div>
  );
}
