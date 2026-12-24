// The one window every behavior editor uses (ADR 0020), GLIDE's: the
// behavior's name at the top (EditorHeader); its parts as cards on the left
// (EditorCards: the behavior first, then its patterns, steps or outputs); the
// selected card's editor on the right; Cancel and Apply at the foot. Nothing
// is written while you edit: Apply is one operation. Leaving with changes asks
// first. On a phone the cards come first and a card opens full screen with
// Back in the head. An editor with little in it (a profile's timing) asks to
// `fit`: the window is as tall as its content, up to the same limit, and
// narrower. Cards marked `swap` have a grip: dragged onto another (or Alt +
// ↑/↓), the two swap what they do (`onSwap`), as in GLIDE. The host
// (BehaviorEditorHost) draws it on the page's body.

import { useApplyLabel } from "../../draft/useApplyLabel";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Button } from "../../shared/kit";
import { cx } from "../../shared/cx";
import { getWording, termFor } from "../../shared/terms";
import { useCardSwap } from "./useCardSwap";
import { askConfirm } from "../../shared/messages/store";
import { EditorCards, type EditorAdd, type EditorCard } from "./EditorCards";
import { EditorHeader } from "./EditorHeader";
import { KindIcon } from "./KindIcon";
import type { LibraryKind } from "../library";

export type { EditorCard };

export interface EditorShellProps {
  /** What kind it edits: the head's icon and "Your name for this …". */
  kind: LibraryKind;
  /** What it is, in the app's voice: "Tap pattern 3", "New tap pattern". */
  subtitle: string;
  name: string;
  /** Changes the name; left out, the name is shown and cannot be changed (the board default). */
  onName?: (name: string) => void;
  /** Shown in the empty name box. */
  namePlaceholder: string;
  cards: readonly EditorCard[];
  selected: string;
  onSelect: (id: string) => void;
  add?: EditorAdd;
  /** Rows of its own under the cards (a macro's steps); `open` selects one and,
   *  on a phone, opens its editor. */
  list?: (open: (id: string) => void) => ReactNode;
  /** Something changed since the window opened. */
  dirty: boolean;
  /** Why Apply cannot go ahead, or null. */
  problem: string | null;
  /** Applies; true when done, so the window closes. */
  onApply: () => Promise<boolean>;
  onClose: () => void;
  /** As tall as what is in it (up to the usual height), and narrower: for an editor with a few fields. */
  fit?: boolean;
  /** Two `swap` cards swap what they do. */
  onSwap?: (from: string, to: string) => void;
  children: ReactNode;
}

/** Asks before leaving with changes; true when the window may close. */
async function mayLeave(dirty: boolean): Promise<boolean> {
  if (!dirty) return true;
  return askConfirm({ title: "Discard your changes?", body: "Nothing you changed here has been applied.", confirmLabel: "Discard", cancelLabel: termFor("button.keepEditing", getWording()), danger: true });
}

export function EditorShell(props: EditorShellProps) {
  const { kind, subtitle, name, onName, namePlaceholder, cards, selected, onSelect, add, list, dirty, problem, onApply, onClose, fit = false, onSwap, children } = props;
  const swappable = cards.filter((card) => card.swap).map((card) => card.id);
  const applyLabel = useApplyLabel();
  const swap = useCardSwap(swappable, (from, to) => onSwap?.(from, to));
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const leave = async () => {
    if (await mayLeave(dirty)) onClose();
  };
  const leaveRef = useRef(leave);
  leaveRef.current = leave;
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) void leaveRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const apply = async () => {
    setBusy(true);
    const done = await onApply();
    setBusy(false);
    if (done) onClose();
  };
  const pick = (id: string) => {
    onSelect(id);
    setPhoneOpen(true);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-well/80 backdrop-blur-md sm:p-4">
      <div
        role="dialog"
        aria-label={subtitle}
        className={cx(
          "flex h-dvh w-full flex-col overflow-hidden border-line-strong bg-panel shadow-2xl sm:rounded-2xl sm:border",
          fit ? "sm:h-auto sm:max-h-[90dvh] sm:w-[min(96vw,720px)]" : "sm:h-[min(46rem,90dvh)] sm:w-[min(96vw,1024px)]",
        )}
      >
        <EditorHeader
          kind={kind}
          name={name}
          onName={onName}
          placeholder={namePlaceholder}
          subline={subtitle}
          open={phoneOpen ? (cards.find((card) => card.id === selected)?.label ?? cards.find((card) => card.id === selected)?.value ?? subtitle) : null}
          onBack={() => setPhoneOpen(false)}
          onClose={() => void leave()}
        />
        <div className="flex min-h-0 flex-1">
          <EditorCards cards={cards} icon={<KindIcon kind={kind} />} selected={selected} onSelect={pick} swap={onSwap ? swap : null} list={list?.(pick)} add={add} hidden={phoneOpen} />
          <div className={cx("flex min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5", !phoneOpen && "max-sm:hidden")}>{children}</div>
        </div>
        <div className="flex shrink-0 items-center gap-2 border-t border-line px-5 py-3">
          <span className="min-w-0 flex-1 truncate text-small text-warn">{dirty ? problem : null}</span>
          <Button className="rounded-xl px-5 py-2.5 font-semibold text-mute" onClick={() => void leave()}>
            Cancel
          </Button>
          <Button variant="primary" className="rounded-xl px-5 py-2.5" disabled={!dirty || problem !== null || busy} reason={problem ?? "Nothing changed"} onClick={() => void apply()}>
            {applyLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
