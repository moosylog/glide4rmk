// The editor window's head, GLIDE's: the kind's icon, "Your name for this …"
// over the name on a line to write on, and close. On a phone with a card's
// editor open it is the way back to the cards, with the name and the card.

import type { ReactNode } from "react";
import { CloseIcon, ChevronRightIcon, PencilIcon } from "../../shared/icons";
import { termFor, useTerms, useWording } from "../../shared/terms";
import { LIBRARY_KINDS, type LibraryKind } from "../library";
import { KindIcon } from "./KindIcon";

function NameLine({ kind, name, onName, placeholder }: { kind: LibraryKind; name: string; onName: (name: string) => void; placeholder: string }) {
  const term = useTerms();
  const wording = useWording();
  const word = termFor(LIBRARY_KINDS[kind].one, wording);
  // In plain words the firmware's own word follows, quietly: "conditional key (fork)".
  const own = termFor(LIBRARY_KINDS[kind].one, "technical");
  const sub = wording === "friendly" && own.toLowerCase() !== word.toLowerCase() ? own.toLowerCase() : null;
  return (
    <label className="flex min-w-0 flex-col">
      <span className="text-caption font-semibold uppercase tracking-widest text-mute">
        {term("editor.nameFor", { kind: word.toLowerCase() })}
        {sub && <span className="font-normal normal-case tracking-normal"> ({sub})</span>}
      </span>
      <span className="flex min-w-0 items-center gap-1.5">
        <input
          value={name}
          onChange={(event) => onName(event.target.value)}
          placeholder={placeholder}
          aria-label="Name"
          className="min-w-0 flex-1 border-b border-line-strong bg-transparent py-0.5 text-ui font-semibold text-ink outline-none placeholder:text-faint focus:border-accent"
        />
        <span className="shrink-0 text-mute">
          <PencilIcon size={13} />
        </span>
      </span>
    </label>
  );
}

export function EditorHeader({
  kind,
  name,
  onName,
  placeholder,
  subline,
  open,
  onBack,
  onClose,
}: {
  kind: LibraryKind;
  name: string;
  /** Changes the name; left out, the name is shown and cannot be changed. */
  onName?: (name: string) => void;
  placeholder: string;
  /** A quiet line under the name. */
  subline: string;
  /** On a phone, the card whose editor is open (null: the cards show). */
  open: ReactNode | null;
  onBack: () => void;
  onClose: () => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-3 border-b border-line px-5 py-3">
      {open !== null && (
        <div className="flex min-w-0 flex-1 items-center gap-3 sm:hidden">
          <button type="button" aria-label="Back to the cards" onClick={onBack} className="shrink-0 rotate-180 cursor-pointer text-mute hover:text-ink">
            <ChevronRightIcon size={18} />
          </button>
          <div className="min-w-0 flex-1">
            <div className="truncate text-caption font-semibold uppercase tracking-widest text-mute">{name || placeholder}</div>
            <div className="truncate text-ui font-semibold text-ink">{open}</div>
          </div>
        </div>
      )}
      <div className={open !== null ? "flex min-w-0 flex-1 items-center gap-2.5 max-sm:hidden" : "flex min-w-0 flex-1 items-center gap-2.5"}>
        <span className="shrink-0 text-accent">
          <KindIcon kind={kind} size={18} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {onName ? <NameLine kind={kind} name={name} onName={onName} placeholder={placeholder} /> : <span className="text-title font-semibold text-ink">{name}</span>}
          <span className="truncate text-small text-mute">{subline}</span>
        </div>
      </div>
      <button type="button" aria-label="Close" onClick={onClose} className="shrink-0 cursor-pointer text-mute hover:text-ink">
        <CloseIcon size={18} />
      </button>
    </div>
  );
}
